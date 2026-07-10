import { useState } from "react";
import { useMaterials, useSubjects, useInvalidate } from "@/hooks/useStudyData";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, ImageIcon, Link2, Plus, Trash2, Download, ExternalLink } from "lucide-react";
import { toast } from "sonner";

export default function Materials() {
  const { user } = useAuth();
  const { data: materials = [] } = useMaterials();
  const { data: subjects = [] } = useSubjects();
  const inv = useInvalidate();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [tab, setTab] = useState<"file"|"link">("file");
  const [title, setTitle] = useState(""); const [url, setUrl] = useState(""); const [subjectId, setSubjectId] = useState<string>(""); const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const handleAdd = async () => {
    if (!title.trim()) return toast.error("Title required");
    setBusy(true);
    try {
      if (tab === "link") {
        if (!url.trim()) { toast.error("URL required"); return; }
        try { new URL(url); } catch { toast.error("Invalid URL"); return; }
        const { error } = await supabase.from("materials").insert({ user_id: user!.id, title: title.trim(), url, type: "link", subject_id: subjectId || null });
        if (error) throw error;
      } else {
        if (!file) { toast.error("Choose a file"); return; }
        if (file.size > 20 * 1024 * 1024) { toast.error("Max 20MB"); return; }
        const ext = file.name.split(".").pop();
        const path = `${user!.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("materials").upload(path, file);
        if (upErr) throw upErr;
        const isImg = file.type.startsWith("image/");
        const { error } = await supabase.from("materials").insert({ user_id: user!.id, title: title.trim(), file_path: path, type: isImg ? "image" : "pdf", subject_id: subjectId || null });
        if (error) throw error;
      }
      toast.success("Material added"); setTitle(""); setUrl(""); setFile(null); setOpen(false); inv("materials");
    } catch (e:any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const openMaterial = async (m: any) => {
    if (m.url) { window.open(m.url, "_blank"); return; }
    if (m.file_path) {
      const { data, error } = await supabase.storage.from("materials").createSignedUrl(m.file_path, 60*60);
      if (error) return toast.error(error.message);
      window.open(data.signedUrl, "_blank");
    }
  };

  const del = async (m: any) => {
    if (m.file_path) await supabase.storage.from("materials").remove([m.file_path]);
    await supabase.from("materials").delete().eq("id", m.id);
    inv("materials");
  };

  const filtered = materials.filter(m => filter === "all" ? true : m.subject_id === filter);

  const iconFor = (t: string) => t === "pdf" ? FileText : t === "image" ? ImageIcon : Link2;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Study Materials</h1>
          <p className="text-muted-foreground">Upload PDFs, images, or save links.</p>
        </div>
        <div className="flex gap-2">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Filter"/></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All subjects</SelectItem>
              {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button className="gradient-primary text-primary-foreground border-0"><Plus className="h-4 w-4 mr-1"/>Add</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add material</DialogTitle></DialogHeader>
              <Tabs value={tab} onValueChange={(v:any)=>setTab(v)}>
                <TabsList className="grid grid-cols-2 w-full"><TabsTrigger value="file">File</TabsTrigger><TabsTrigger value="link">Link</TabsTrigger></TabsList>
              </Tabs>
              <div className="space-y-3 mt-3">
                <div><Label>Title</Label><Input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} /></div>
                <div><Label>Subject (optional)</Label>
                  <Select value={subjectId} onValueChange={setSubjectId}>
                    <SelectTrigger><SelectValue placeholder="None"/></SelectTrigger>
                    <SelectContent>{subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                {tab === "file" ? (
                  <div><Label>File (PDF or image, max 20MB)</Label><Input type="file" accept=".pdf,image/*" onChange={e=>setFile(e.target.files?.[0] ?? null)} /></div>
                ) : (
                  <div><Label>URL</Label><Input type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://…" /></div>
                )}
              </div>
              <DialogFooter><Button onClick={handleAdd} disabled={busy}>{busy?"Saving…":"Add"}</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed border-2"><CardContent className="py-16 text-center text-muted-foreground">No materials yet.</CardContent></Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(m => {
            const Icon = iconFor(m.type);
            const subject = subjects.find(s => s.id === m.subject_id);
            return (
              <Card key={m.id} className="border-border/60 shadow-soft hover:shadow-elevated transition-shadow group">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="h-11 w-11 rounded-xl grid place-items-center text-primary-foreground gradient-primary"><Icon className="h-5 w-5" /></div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{m.title}</div>
                      <div className="text-xs text-muted-foreground capitalize">{m.type}{subject?` · ${subject.name}`:""}</div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <Button size="sm" variant="outline" className="flex-1" onClick={()=>openMaterial(m)}>
                      {m.url ? <ExternalLink className="h-4 w-4 mr-1"/> : <Download className="h-4 w-4 mr-1"/>}Open
                    </Button>
                    <Button size="icon" variant="ghost" onClick={()=>del(m)}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
