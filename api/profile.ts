import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { ask, TournamentStudent } from "./tournaments";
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
