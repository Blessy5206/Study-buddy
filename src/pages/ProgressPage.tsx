import { useSubjects, useTopics } from "@/hooks/useStudyData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, Legend } from "recharts";

const STATUS_COLORS: Record<string,string> = { completed: "hsl(152 65% 42%)", in_progress: "hsl(38 92% 55%)", pending: "hsl(220 12% 65%)" };

export default function ProgressPage() {
  const { data: subjects = [] } = useSubjects();
  const { data: topics = [] } = useTopics();

  const bySubject = subjects.map(s => {
    const t = topics.filter(x => x.subject_id === s.id);
    return {
      name: s.name,
      Completed: t.filter(x=>x.status==="completed").length,
      "In progress": t.filter(x=>x.status==="in_progress").length,
      Pending: t.filter(x=>x.status==="pending").length,
      color: s.color,
    };
  });

  const statusPie = ["completed","in_progress","pending"].map(st => ({
    name: st.replace("_"," "), value: topics.filter(t=>t.status===st).length, key: st,
  })).filter(x => x.value > 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-extrabold">Progress Analytics</h1>
        <p className="text-muted-foreground">See how you're tracking across subjects.</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border-border/60 shadow-soft">
          <CardHeader><CardTitle>Subject breakdown</CardTitle></CardHeader>
          <CardContent className="h-80">
            {bySubject.length === 0 ? <p className="text-sm text-muted-foreground">No data yet.</p> : (
              <ResponsiveContainer>
                <BarChart data={bySubject}>
                  <XAxis dataKey="name" tick={{fontSize:12}} />
                  <YAxis allowDecimals={false} tick={{fontSize:12}} />
                  <Tooltip contentStyle={{borderRadius:12, border:"1px solid hsl(var(--border))"}} />
                  <Legend />
                  <Bar dataKey="Completed" stackId="a" fill="hsl(152 65% 42%)" radius={[8,8,0,0]} />
                  <Bar dataKey="In progress" stackId="a" fill="hsl(38 92% 55%)" />
                  <Bar dataKey="Pending" stackId="a" fill="hsl(220 12% 65%)" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-soft">
          <CardHeader><CardTitle>Status distribution</CardTitle></CardHeader>
          <CardContent className="h-80">
            {statusPie.length === 0 ? <p className="text-sm text-muted-foreground">No data yet.</p> : (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={statusPie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={3}>
                    {statusPie.map(e => <Cell key={e.key} fill={STATUS_COLORS[e.key]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/60 shadow-soft">
        <CardHeader><CardTitle>Per-subject completion</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {subjects.length === 0 && <p className="text-sm text-muted-foreground">Add subjects to see analytics.</p>}
          {subjects.map(s => {
            const t = topics.filter(x => x.subject_id === s.id);
            const done = t.filter(x => x.status==="completed").length;
            const pct = t.length ? Math.round((done/t.length)*100) : 0;
            return (
              <div key={s.id}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{background:s.color}}/>{s.name}</span>
                  <span className="text-muted-foreground">{pct}% · {done}/{t.length}</span>
                </div>
                <Progress value={pct} className="h-2.5" />
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
