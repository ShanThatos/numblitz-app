import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import * as z from "zod/mini";
import { ask, askTutor, TournamentStudent } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

export type Student = TournamentStudent;

export const useSaveStudent = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (student: Student) =>
      ask("/student", TournamentStudent, student),
    onSuccess: () =>
      Promise.all(
        ["profile", "tournaments", "progress"].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });
};

export const profileQuery = (id: string) => ({
  queryKey: ["profile", id],
  queryFn: async () =>
    await supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .single()
      .throwOnError(),
});

export const useProfile = () => {
  const id = useUser()?.id ?? "";
  return useQueryFocusRefetch({ ...profileQuery(id), enabled: !!id });
};

export const useParentEmail = () => {
  const id = useUser()?.id ?? "";
  return useQueryFocusRefetch({
    queryKey: ["parent-email", id],
    queryFn: async () =>
      (await supabase.rpc("my_parent_email").throwOnError()).data,
    enabled: !!id,
  });
};

export const useDeletionEmail = () => {
  const id = useUser()?.id ?? "";
  return useQueryFocusRefetch({
    queryKey: ["parent-email", id, "deletion"],
    queryFn: async () =>
      (await supabase.rpc("my_deletion_email").throwOnError()).data,
    enabled: !!id,
  });
};

const SentTo = z.object({ id: z.string(), email: z.string() });

export const sendDeleteCode = () => askTutor("/delete/code", SentTo, {});

export const enterDeleteCode = (id: string, code: string) =>
  askTutor("/delete/enter", z.unknown(), { id, code });

export const sendParentCode = (email: string) =>
  askTutor("/parent/code", SentTo, { email });

export const enterParentCode = (id: string, code: string, email: string) =>
  askTutor("/parent/enter", z.object({ id: z.string() }), { id, code, email });

export const finishParentChange = (id: string, code: string) =>
  askTutor("/parent/finish", z.unknown(), { id, code });
