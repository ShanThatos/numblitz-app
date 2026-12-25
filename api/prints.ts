import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { ask, TestReview, Tournament, TournamentRefusal } from "./tournaments";

export interface PrintSummary {
  id: string;
  level: Tournament["level"];
  created_at: string;
}

/** A test on paper. It is saved, so that it can be printed again. */
export interface PrintedTest extends PrintSummary {
  questions: TestReview["questions"];
}

/** The tests that this account made, newest first. Refused unless it may make some. */
export const usePrints = () => {
  const user = useUser();
  return useQuery({
    queryKey: ["prints", user?.id],
    queryFn: async () =>
      (await ask<{ tests: PrintSummary[] }>("/prints")).tests,
    enabled: !!user,
    retry: (count, error) => count < 2 && !(error instanceof TournamentRefusal),
  });
};

export const useMakePrint = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (level: Tournament["level"]) =>
      ask<PrintedTest>("/prints", { level }),
    onSettled: () => client.invalidateQueries({ queryKey: ["prints"] }),
  });
};

export const getPrint = (id: string) => ask<PrintedTest>(`/prints?id=${id}`);
