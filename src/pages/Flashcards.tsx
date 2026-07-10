import { useState } from "react";
import { useFlashcards, useSubjects, useInvalidate } from "@/hooks/useStudyData";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { toast } from "sonner";

export default function Flashcards() {
  const { user } = useAuth();
  const { data: cards = [] } = useFlashcards();
  const { data: subjects = [] } = useSubjects();
  const inv = useInvalidate();
  const [open, setOpen] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [q, setQ] = useState(""); const [a, setA] = useState(""); const [sid, setSid] = useState("");
  const [idx, setIdx] = useState(0); const [flipped, setFlipped] = useState(false);

  const filtered = cards.filter(c => subjectFilter === "all" ? true : c.subject_id === subjectFilter);
  const card = filtered[idx];

  const add = async () => {
    if (!q.trim() || !a.trim()) return toast.error("Both fields required");
    const { error } = await supabase.from("flashcards").insert({ user_id: user!.id, question: q.trim(), answer: a.trim(), subject_id: sid || null });
    if (error) return toast.error(error.message);
    toast.success("Flashcard added"); setQ(""); setA(""); setOpen(false); inv("flashcards");
  };
  const del = async (id: string) => { await supabase.from("flashcards").delete().eq("id", id); inv("flashcards"); if (idx >= filtered.length - 1) setIdx(0); };

  const next = () => { setFlipped(false); setIdx(i => (i + 1) % filtered.length); };
  const prev = () => { setFlipped(false); setIdx(i => (i - 1 + filtered.length) % filtered.length); };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Quick Revision · Flashcards</h1>
          <p className="text-muted-foreground">Tap the card to flip. Practice in short, focused bursts.</p>
        </div>
        <div className="flex gap-2">
          <Select value={subjectFilter} onValueChange={(v)=>{setSubjectFilter(v); setIdx(0); setFlipped(false);}}>
            <SelectTrigger className="w-44"><SelectValue/></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All subjects</SelectItem>
              {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="gradient-primary text-primary-foreground border-0"><Plus className="h-4 w-4 mr-1"/>New card</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New flashcard</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Subject (optional)</Label>
                  <Select value={sid} onValueChange={setSid}>
                    <SelectTrigger><SelectValue placeholder="None"/></SelectTrigger>
                    <SelectContent>{subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Question</Label><Textarea value={q} onChange={e=>setQ(e.target.value)} maxLength={500} /></div>
                <div><Label>Answer</Label><Textarea value={a} onChange={e=>setA(e.target.value)} maxLength={1000} /></div>
              </div>
              <DialogFooter><Button onClick={add}>Add</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed border-2"><CardContent className="py-16 text-center text-muted-foreground">No flashcards yet.</CardContent></Card>
      ) : (
        <div className="space-y-4">
          <div className="text-center text-sm text-muted-foreground">{idx+1} / {filtered.length}</div>
          <div className="perspective-1000 max-w-2xl mx-auto" style={{perspective:"1200px"}}>
            <div
              onClick={()=>setFlipped(f=>!f)}
              className="relative h-72 sm:h-96 cursor-pointer transition-transform duration-500"
              style={{transformStyle:"preserve-3d", transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)"}}
            >
              <div className="absolute inset-0 rounded-3xl shadow-elevated gradient-primary text-primary-foreground p-8 flex flex-col justify-between" style={{backfaceVisibility:"hidden"}}>
                <div className="text-xs uppercase tracking-widest opacity-80">Question</div>
                <div className="text-2xl sm:text-3xl font-bold leading-snug text-center">{card?.question}</div>
                <div className="text-xs opacity-80 flex items-center gap-1 justify-center"><RotateCw className="h-3 w-3"/> Tap to flip</div>
              </div>
              <div className="absolute inset-0 rounded-3xl shadow-elevated bg-card border p-8 flex flex-col justify-between" style={{backfaceVisibility:"hidden", transform:"rotateY(180deg)"}}>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">Answer</div>
                <div className="text-xl sm:text-2xl font-semibold leading-snug text-center">{card?.answer}</div>
                <div className="text-xs text-muted-foreground flex items-center gap-1 justify-center"><RotateCw className="h-3 w-3"/> Tap to flip back</div>
              </div>
            </div>
          </div>
          <div className="flex justify-center gap-2 max-w-2xl mx-auto">
            <Button variant="outline" onClick={prev}><ChevronLeft className="h-4 w-4 mr-1"/>Prev</Button>
            <Button variant="outline" onClick={()=>card && del(card.id)}><Trash2 className="h-4 w-4 mr-1"/>Delete</Button>
            <Button onClick={next}>Next<ChevronRight className="h-4 w-4 ml-1"/></Button>
          </div>
        </div>
      )}
    </div>
  );
}
