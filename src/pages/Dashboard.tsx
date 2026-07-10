import { useMemo } from "react";
import { useSubjects, useTopics, usePlans } from "@/hooks/useStudyData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { BookOpen, CheckCircle2, ListTodo, CalendarClock, Activity, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { format, isToday, parseISO, differenceInDays } from "date-fns";

function StatCard({ icon: Icon, label, value, hint, gradient }: any) {
  return (
    <Card className="overflow-hidden border-border/60 shadow-soft hover:shadow-elevated transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="text-3xl font-bold mt-1">{value}</div>
            {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
          </div>
          <div className={`h-11 w-11 rounded-xl grid place-items-center text-primary-foreground ${gradient}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data: subjects = [] } = useSubjects();
  const { data: topics = [] } = useTopics();
  const { data: plans = [] } = usePlans();

  const completed = topics.filter(t => t.status === "completed").length;
  const pending = topics.length - completed;
  const todayTasks = plans.filter(p => isToday(parseISO(p.scheduled_date)) && p.status === "pending");
  const progressPct = topics.length ? Math.round((completed / topics.length) * 100) : 0;

  const stress = useMemo(() => {
    const upcomingExam = subjects
      .map(s => s.exam_date ? differenceInDays(parseISO(s.exam_date), new Date()) : null)
      .filter((d): d is number => d !== null && d >= 0)
      .sort((a,b)=>a-b)[0];
    const highPriorityPending = topics.filter(t => t.priority === "high" && t.status !== "completed").length;
    let score = 0;
    if (upcomingExam !== undefined) { if (upcomingExam <= 3) score += 3; else if (upcomingExam <= 7) score += 2; else if (upcomingExam <= 14) score += 1; }
    if (pending > 15) score += 2; else if (pending > 7) score += 1;
    score += Math.min(highPriorityPending, 3);
    if (score >= 5) return { label: "High", color: "bg-danger text-white", tip: "Take a deep breath. Focus on the highest-priority topic." };
    if (score >= 3) return { label: "Medium", color: "bg-warning text-white", tip: "Stay consistent. Stick to today's plan." };
    return { label: "Low", color: "bg-success text-white", tip: "You're doing great. Keep the momentum." };
  }, [subjects, topics, pending]);

  const nextExam = subjects
    .filter(s => s.exam_date)
    .sort((a,b)=> parseISO(a.exam_date!).getTime() - parseISO(b.exam_date!).getTime())[0];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-sm text-muted-foreground">{format(new Date(), "EEEE, MMM d")}</div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Hi, <span className="text-gradient-primary">{user?.user_metadata?.display_name ?? user?.email?.split("@")[0]}</span> 👋</h1>
          <p className="text-muted-foreground mt-1">Here's your study overview for today.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link to="/subjects">Add subject</Link></Button>
          <Button asChild className="gradient-primary text-primary-foreground border-0"><Link to="/planner">Plan revisions</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={BookOpen} label="Total Subjects" value={subjects.length} gradient="gradient-primary" />
        <StatCard icon={CheckCircle2} label="Completed Topics" value={completed} hint={`${progressPct}% of all`} gradient="gradient-accent" />
        <StatCard icon={ListTodo} label="Pending Topics" value={pending} gradient="gradient-warm" />
        <StatCard icon={CalendarClock} label="Today's Tasks" value={todayTasks.length} hint={nextExam?.exam_date ? `Next exam in ${differenceInDays(parseISO(nextExam.exam_date), new Date())}d` : "No exam set"} gradient="gradient-primary" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border-border/60 shadow-soft">
          <CardHeader><CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5 text-primary" /> Overall Progress</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <div>
              <div className="flex justify-between text-sm mb-2"><span className="text-muted-foreground">Total completion</span><span className="font-semibold">{progressPct}%</span></div>
              <Progress value={progressPct} className="h-3" />
            </div>
            <div className="space-y-3">
              {subjects.slice(0,5).map(s => {
                const sTopics = topics.filter(t => t.subject_id === s.id);
                const done = sTopics.filter(t => t.status === "completed").length;
                const pct = sTopics.length ? Math.round((done/sTopics.length)*100) : 0;
                return (
                  <div key={s.id}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{background:s.color}} />{s.name}</span>
                      <span className="text-muted-foreground">{done}/{sTopics.length}</span>
                    </div>
                    <Progress value={pct} className="h-2" />
                  </div>
                );
              })}
              {subjects.length === 0 && <p className="text-sm text-muted-foreground">No subjects yet. <Link to="/subjects" className="text-primary underline">Add your first subject</Link>.</p>}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-soft overflow-hidden">
          <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-accent" /> Stress Level</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge className={`${stress.color} text-base px-3 py-1 border-0`}>{stress.label}</Badge>
              <span className="text-sm text-muted-foreground">today</span>
            </div>
            <p className="text-sm text-muted-foreground">{stress.tip}</p>
            <div className="rounded-xl p-4 card-surface border">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Today's tasks</div>
              {todayTasks.length === 0 ? (
                <p className="text-sm">Nothing scheduled. Enjoy or get ahead!</p>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {todayTasks.slice(0,4).map(p => {
                    const t = topics.find(x => x.id === p.topic_id);
                    return <li key={p.id} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary" />{t?.name ?? "Topic"}</li>;
                  })}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
