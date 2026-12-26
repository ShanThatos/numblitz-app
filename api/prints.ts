import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { LessonStep } from "~/lib/trickPage";
import {
  ask,
  Subject,
  TestReview,
  Tournament,
  TournamentRefusal,
} from "./tournaments";

export interface PrintSummary {
  id: string;
  subject: Subject;
  /** General math has one kind of test, for middle school. */
  level: Tournament["level"];
  created_at: string;
}

/** A test on paper. It is saved, so that it can be printed again. */
export interface PrintedTest extends PrintSummary {
  questions: TestReview["questions"];
  /** For each question, how to work it out, or null where its trick has no steps. */
  steps?: (LessonStep[] | null)[];
}

/** Short enough to tell tests apart, and on all of their pages. */
export const testCode = ({ id }: Pick<PrintedTest, "id">) =>
  id.slice(0, 5).toUpperCase();

/** The tests that this account made, newest first, and how many more it can make this month. */
export const usePrints = () => {
  const user = useUser();
  return useQuery({
    queryKey: ["prints", user?.id],
    queryFn: () =>
      ask<{
        tests: PrintSummary[];
        left: number;
        /** Whether only members can make new ones, and this isn't one. */
        locked?: boolean;
      }>("/prints"),
    enabled: !!user,
    retry: (count, error) => count < 2 && !(error instanceof TournamentRefusal),
  });
};

export const useMakePrint = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (test: Pick<PrintSummary, "subject" | "level">) =>
      ask<PrintedTest>("/prints", test),
    onSettled: () => client.invalidateQueries({ queryKey: ["prints"] }),
  });
};

export const getPrint = (id: string) => ask<PrintedTest>(`/prints?id=${id}`);
