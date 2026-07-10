import { useState } from "react";
import { useSubjects, useTopics, useInvalidate } from "@/hooks/useStudyData";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, BookOpen, Flame, CheckCircle2, Circle, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";

const COLORS = ["#6366f1","#10b981","#f59e0b","#ef4444","#06b6d4","#ec4899","#8b5cf6"];

const priorityStyle = {
  high: "bg-danger/15 text-danger border-danger/30",
  medium: "bg-warning/15 text-warning border-warning/30",
  low: "bg-muted text-muted-foreground border-border",
};

export default function Subjects() {
  const { user } = useAuth();
  const { data: subjects = [] } = useSubjects();
  const { data: topics = [] } = useTopics();
  const inv = useInvalidate();
  const [active, setActive] = useState<string | null>(null);
  const [openSub, setOpenSub] = useState(false);
  const [openTopic, setOpenTopic] = useState(false);

  // form state
  const [sName, setSName] = useState(""); const [sColor, setSColor] = useState(COLORS[0]); const [sExam, setSExam] = useState("");
  const [tName, setTName] = useState(""); const [tPriority, setTPriority] = useState<"low"|"medium"|"high">("medium"); const [tMins, setTMins] = useState(60);

  const addSubject = async () => {
    if (!sName.trim()) return toast.error("Name required");
    const { error } = await supabase.from("subjects").insert({ user_id: user!.id, name: sName.trim(), color: sColor, exam_date: sExam || null });
    if (error) return toast.error(error.message);
    toast.success("Subject added"); setSName(""); setSExam(""); setOpenSub(false); inv("subjects");
  };
  const delSubject = async (id: string) => {
    if (!confirm("Delete this subject and all its topics?")) return;
    const { error } = await supabase.from("subjects").delete().eq("id", id);
    if (error) return toast.error(error.message);
    inv("subjects"); inv("topics");
  };
  const addTopic = async () => {
    if (!tName.trim() || !active) return;
    const { error } = await supabase.from("topics").insert({ user_id: user!.id, subject_id: active, name: tName.trim(), priority: tPriority, estimated_minutes: tMins });
    if (error) return toast.error(error.message);
    toast.success("Topic added"); setTName(""); setOpenTopic(false); inv("topics");
  };
  const cycleStatus = async (id: string, current: string) => {
    const next = current === "pending" ? "in_progress" : current === "in_progress" ? "completed" : "pending";
    const { error } = await supabase.from("topics").update({ status: next }).eq("id", id);
    if (error) return toast.error(error.message);
    inv("topics");
  };
  const delTopic = async (id: string) => {
    const { error } = await supabase.from("topics").delete().eq("id", id);
    if (error) return toast.error(error.message);
    inv("topics");
  };

  const visibleTopics = active ? topics.filter(t => t.subject_id === active) : [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-extrabold">Subjects & Topics</h1>
          <p className="text-muted-foreground">Organize what you study. Mark priorities.</p>
        </div>
        <Dialog open={openSub} onOpenChange={setOpenSub}>
          <DialogTrigger asChild><Button className="gradient-primary text-primary-foreground border-0"><Plus className="h-4 w-4 mr-1" /> New subject</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New subject</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Name</Label><Input value={sName} onChange={e=>setSName(e.target.value)} placeholder="e.g. Mathematics" maxLength={80} /></div>
              <div><Label>Exam date (optional)</Label><Input type="date" value={sExam} onChange={e=>setSExam(e.target.value)} /></div>
              <div><Label>Color</Label>
                <div className="flex gap-2 mt-1.5">{COLORS.map(c => <button key={c} onClick={()=>setSColor(c)} className={`h-8 w-8 rounded-full border-2 ${sColor===c?"border-foreground":"border-transparent"}`} style={{background:c}} />)}</div>
              </div>
            </div>
            <DialogFooter><Button onClick={addSubject}>Create</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-3">
          {subjects.length === 0 && <p className="text-sm text-muted-foreground">No subjects yet — create your first one.</p>}
          {subjects.map(s => {
            const count = topics.filter(t => t.subject_id === s.id).length;
            const done = topics.filter(t => t.subject_id === s.id && t.status === "completed").length;
            const isActive = active === s.id;
            return (
              <Card key={s.id} className={`cursor-pointer transition-all border-border/60 ${isActive ? "ring-2 ring-primary shadow-elevated" : "hover:shadow-soft"}`} onClick={()=>setActive(s.id)}>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl grid place-items-center text-white" style={{background:s.color}}><BookOpen className="h-5 w-5" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{s.name}</div>
                    <div className="text-xs text-muted-foreground">{done}/{count} topics{s.exam_date ? ` · Exam ${format(parseISO(s.exam_date),"MMM d")}` : ""}</div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={(e)=>{e.stopPropagation(); delSubject(s.id);}}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="lg:col-span-2 border-border/60 shadow-soft">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{active ? subjects.find(s=>s.id===active)?.name : "Select a subject"}</CardTitle>
            {active && (
              <Dialog open={openTopic} onOpenChange={setOpenTopic}>
                <DialogTrigger asChild><Button size="sm"><Plus className="h-4 w-4 mr-1"/>Add topic</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>New topic</DialogTitle></DialogHeader>
                  <div className="space-y-3">
                    <div><Label>Name</Label><Input value={tName} onChange={e=>setTName(e.target.value)} maxLength={120} /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>Priority</Label>
                        <Select value={tPriority} onValueChange={(v:any)=>setTPriority(v)}>
                          <SelectTrigger><SelectValue/></SelectTrigger>
                          <SelectContent><SelectItem value="high">High</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="low">Low</SelectItem></SelectContent>
                        </Select>
                      </div>
                      <div><Label>Est. minutes</Label><Input type="number" min={5} max={600} value={tMins} onChange={e=>setTMins(parseInt(e.target.value)||60)} /></div>
                    </div>
                  </div>
                  <DialogFooter><Button onClick={addTopic}>Add</Button></DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </CardHeader>
          <CardContent>
            {!active && <p className="text-sm text-muted-foreground">Pick a subject on the left to manage its topics.</p>}
            {active && visibleTopics.length === 0 && <p className="text-sm text-muted-foreground">No topics yet.</p>}
            <ul className="space-y-2">
              {visibleTopics.sort((a,b)=>{const o={high:0,medium:1,low:2}; return o[a.priority]-o[b.priority];}).map(t => {
                const Icon = t.status === "completed" ? CheckCircle2 : t.status === "in_progress" ? PlayCircle : Circle;
                return (
                  <li key={t.id} className={`flex items-center gap-3 rounded-xl border p-3 ${t.priority==="high"?"border-l-4 border-l-danger":""}`}>
                    <button onClick={()=>cycleStatus(t.id, t.status)} className="text-primary"><Icon className="h-5 w-5" /></button>
                    <div className="flex-1 min-w-0">
                      <div className={`font-medium ${t.status==="completed"?"line-through text-muted-foreground":""}`}>{t.name}</div>
                      <div className="text-xs text-muted-foreground">{t.estimated_minutes} min</div>
                    </div>
                    <Badge variant="outline" className={priorityStyle[t.priority]}>{t.priority==="high" && <Flame className="h-3 w-3 mr-1" />}{t.priority}</Badge>
                    <Button size="icon" variant="ghost" onClick={()=>delTopic(t.id)}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
