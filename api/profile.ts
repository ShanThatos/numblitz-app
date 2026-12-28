import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { ask, askTutor, TournamentStudent } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

/** Who uses the account. */
export type Student = TournamentStudent;

/** Saves the name and grade, for competitions too. */
export const useSaveStudent = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (student: Student) => ask<Student>("/student", student),
    onSuccess: () =>
      Promise.all(
        ["profile", "tournaments", "progress"].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });
};

export const useProfile = () => {
  const user = useUser();
  const id = user?.id ?? "";

  const results = useQueryFocusRefetch({
    queryKey: ["profile", id],
    queryFn: async () =>
      await supabase
        .from("profiles")
        .select("*")
        .eq("id", id)
        .single()
        .throwOnError(),
    enabled: !!id,
  });

  return results;
};

/** The address of the parent who gave permission for competitions or the tutor, or null. */
export const useParentEmail = () => {
  const id = useUser()?.id ?? "";
  return useQueryFocusRefetch({
    queryKey: ["parent-email", id],
    queryFn: async () =>
      (await supabase.rpc("my_parent_email").throwOnError()).data,
    enabled: !!id,
  });
};

/** Where the code to delete the account goes. Null for an account that takes none. */
export const useDeletionEmail = () => {
  const id = useUser()?.id ?? "";
  return useQueryFocusRefetch({
    queryKey: ["parent-email", id, "deletion"],
    queryFn: async () =>
      (await supabase.rpc("my_deletion_email").throwOnError()).data,
    enabled: !!id,
  });
};

export const sendDeleteCode = () =>
  askTutor<{ id: string; email: string }>("/delete/code", {});

/** Deletes nothing yet, but lets `deleteAccount` do it for some minutes. */
export const enterDeleteCode = (id: string, code: string) =>
  askTutor("/delete/enter", { id, code });

/** Emails a code to the parent's current address, and gives that address. */
export const sendParentCode = (email: string) =>
  askTutor<{ id: string; email: string }>("/parent/code", { email });

/** Takes that code, and emails another to the new address. */
export const enterParentCode = (id: string, code: string, email: string) =>
  askTutor<{ id: string }>("/parent/enter", { id, code, email });

/** Takes the code from the new address, which is then the parent's. */
export const finishParentChange = (id: string, code: string) =>
  askTutor("/parent/finish", { id, code });
