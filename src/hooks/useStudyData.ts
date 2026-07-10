import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type Subject = { id: string; user_id: string; name: string; color: string; exam_date: string | null; created_at: string };
export type Topic = { id: string; user_id: string; subject_id: string; name: string; status: "pending"|"in_progress"|"completed"; priority: "low"|"medium"|"high"; estimated_minutes: number; created_at: string };
export type Material = { id: string; user_id: string; subject_id: string | null; topic_id: string | null; type: "pdf"|"image"|"link"|"note"; title: string; url: string | null; file_path: string | null; created_at: string };
export type StudyPlan = { id: string; user_id: string; topic_id: string; scheduled_date: string; status: "pending"|"done"|"skipped"; created_at: string };
export type Flashcard = { id: string; user_id: string; subject_id: string | null; question: string; answer: string; created_at: string };

export function useSubjects() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["subjects", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("subjects").select("*").order("created_at", { ascending: false });
      if (error) throw error; return data as Subject[];
    },
  });
}

export function useTopics(subjectId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["topics", user?.id, subjectId ?? "all"],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from("topics").select("*").order("created_at", { ascending: false });
      if (subjectId) q = q.eq("subject_id", subjectId);
      const { data, error } = await q;
      if (error) throw error; return data as Topic[];
    },
  });
}

export function useMaterials() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["materials", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("materials").select("*").order("created_at", { ascending: false });
      if (error) throw error; return data as Material[];
    },
  });
}

export function usePlans() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["plans", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("study_plans").select("*").order("scheduled_date", { ascending: true });
      if (error) throw error; return data as StudyPlan[];
    },
  });
}

export function useFlashcards() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["flashcards", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("flashcards").select("*").order("created_at", { ascending: false });
      if (error) throw error; return data as Flashcard[];
    },
  });
}

export function useInvalidate() {
  const qc = useQueryClient();
  return (key: string) => qc.invalidateQueries({ queryKey: [key] });
}
