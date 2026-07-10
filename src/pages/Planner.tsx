import { useState } from "react";
import { useSubjects, useTopics, usePlans, useInvalidate } from "@/hooks/useStudyData";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Wand2, CalendarRange, CheckCircle2, Circle, Flame } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO, addDays, differenceInDays, isToday, isPast } from "date-fns";

export default function Planner() {
  const { user } = useAuth();
  const { data: subjects = [] } = useSubjects();
  const { data: topics = [] } = useTopics();
  const { data: plans = [] } = usePlans();
  const inv = useInvalidate();
  const [subjectId, setSubjectId] = useState<string>("");
  const [examDate, setExamDate] = useState("");
  const [busy, setBusy] = useState(false);

  const generate = async () => {
    if (!subjectId || !examDate) return toast.error("Choose subject and date");
    const days = differenceInDays(parseISO(examDate), new Date());
    if (days < 0) return toast.error("Exam date must be in the future");
    const subjectTopics = topics.filter(t => t.subject_id === subjectId && t.status !== "completed");
    if (subjectTopics.length === 0) return toast.error("No pending topics for this subject");
    setBusy(true);
    try {
      // Update subject exam date
      await supabase.from("subjects").update({ exam_date: examDate }).eq("id", subjectId);
      // Clear existing pending plans for these topics
      await supabase.from("study_plans").delete().in("topic_id", subjectTopics.map(t=>t.id)).eq("status","pending");

      // Adaptive ordering: high priority first, then medium, then low
      const order = { high: 0, medium: 1, low: 2 } as const;
      const ordered = [...subjectTopics].sort((a,b) => order[a.priority]-order[b.priority]);

      const studyDays = Math.max(1, days);
      const inserts = ordered.map((t, i) => ({
        user_id: user!.id,
        topic_id: t.id,
        scheduled_date: format(addDays(new Date(), Math.min(Math.floor((i / ordered.length) * studyDays), studyDays - 1)), "yyyy-MM-dd"),
      }));
      const { error } = await supabase.from("study_plans").insert(inserts);
      if (error) throw error;
      toast.success(`Plan created with ${inserts.length} sessions`);
      inv("plans"); inv("subjects");
    } catch (e:any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const togglePlan = async (id: string, current: string) => {
    const next = current === "done" ? "pending" : "done";
    await supabase.from("study_plans").update({ status: next }).eq("id", id);
    if (next === "done") {
      const plan = plans.find(p => p.id === id);
      if (plan) await supabase.from("topics").update({ status: "completed" }).eq("id", plan.topic_id);
    }
    inv("plans"); inv("topics");
  };

  // Group plans by date
  const grouped = plans.reduce((acc, p) => {
    (acc[p.scheduled_date] = acc[p.scheduled_date] || []).push(p);
    return acc;
  }, {} as Record<string, typeof plans>);
  const dates = Object.keys(grouped).sort();

  // Adaptive: pull overdue pending forward to today
  const overduePending = plans.filter(p => p.status === "pending" && isPast(parseISO(p.scheduled_date)) && !isToday(parseISO(p.scheduled_date)));

  const reschedule = async () => {
    if (overduePending.length === 0) return toast.info("Nothing to reschedule");
    const today = format(new Date(), "yyyy-MM-dd");
    await supabase.from("study_plans").update({ scheduled_date: today }).in("id", overduePending.map(p=>p.id));
    toast.success(`Moved ${overduePending.length} task(s) to today`);
    inv("plans");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-extrabold">Smart Revision Planner</h1>
        <p className="text-muted-foreground">Generate an adaptive day-wise plan based on your exam date.</p>
      </div>

      <Card className="border-border/60 shadow-soft">
        <CardHeader><CardTitle className="flex items-center gap-2"><Wand2 className="h-5 w-5 text-primary"/>Generate plan</CardTitle></CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <Label>Subject</Label>
              <Select value={subjectId} onValueChange={setSubjectId}>
                <SelectTrigger><SelectValue placeholder="Pick subject"/></SelectTrigger>
                <SelectContent>{subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Exam date</Label><Input type="date" value={examDate} onChange={e=>setExamDate(e.target.value)} /></div>
            <div className="flex items-end"><Button onClick={generate} disabled={busy} className="w-full gradient-primary text-primary-foreground border-0">{busy?"Generating…":"Generate plan"}</Button></div>
          </div>
          {overduePending.length > 0 && (
            <div className="mt-4 flex items-center justify-between rounded-xl bg-warning/10 border border-warning/30 p-3 text-sm">
              <span>{overduePending.length} task(s) are overdue. Auto-adjust to today?</span>
              <Button size="sm" variant="outline" onClick={reschedule}>Reschedule</Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-soft">
        <CardHeader><CardTitle className="flex items-center gap-2"><CalendarRange className="h-5 w-5 text-accent"/>Schedule</CardTitle></CardHeader>
        <CardContent>
          {dates.length === 0 ? (
            <p className="text-sm text-muted-foreground">No plan yet — generate one above.</p>
          ) : (
            <div className="space-y-5">
              {dates.map(d => (
                <div key={d}>
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`px-3 py-1 rounded-full text-xs font-semibold ${isToday(parseISO(d)) ? "gradient-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                      {isToday(parseISO(d)) ? "Today" : format(parseISO(d), "EEE, MMM d")}
                    </div>
                    <div className="text-xs text-muted-foreground">{grouped[d].length} session(s)</div>
                  </div>
                  <ul className="space-y-2">
                    {grouped[d].map(p => {
                      const t = topics.find(x => x.id === p.topic_id);
                      const subj = subjects.find(s => s.id === t?.subject_id);
                      const Icon = p.status === "done" ? CheckCircle2 : Circle;
                      return (
                        <li key={p.id} className={`flex items-center gap-3 rounded-xl border p-3 ${t?.priority==="high"?"border-l-4 border-l-danger":""}`}>
                          <button onClick={()=>togglePlan(p.id, p.status)} className="text-primary"><Icon className="h-5 w-5"/></button>
                          <div className="flex-1 min-w-0">
                            <div className={`font-medium ${p.status==="done"?"line-through text-muted-foreground":""}`}>{t?.name ?? "Topic"}</div>
                            <div className="text-xs text-muted-foreground flex items-center gap-2">
                              {subj && <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{background:subj.color}}/>{subj.name}</span>}
                              <span>·</span><span>{t?.estimated_minutes} min</span>
                            </div>
                          </div>
                          {t?.priority==="high" && <Badge className="bg-danger/15 text-danger border-danger/30" variant="outline"><Flame className="h-3 w-3 mr-1"/>high</Badge>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
