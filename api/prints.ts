import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { FIGURES } from "~/lib/figure";
import { Solution } from "~/lib/trickPage";
import {
  ask,
  Subject,
  TestReview,
  Tournament,
  TournamentRefusal,
} from "./tournaments";

interface Made {
  id: string;
  created_at: string;
  /** How many questions it has. */
  length?: number;
}

export interface TestSummary extends Made {
  subject: Subject;
  level: Tournament["level"];
}

export interface QuizTopic {
  /** The trick's. */
  name: string;
  count: number;
}

/** A quiz with problems of the topics that someone picked, for any grade. */
export interface QuizSummary extends Made {
  subject: "worksheet";
  level: null;
  topics: QuizTopic[];
  shuffled: boolean;
}

export type PrintSummary = TestSummary | QuizSummary;

/** On paper. It is saved, so that it can be printed again. */
export interface PrintedTest extends TestSummary {
  questions: TestReview["questions"];
  /** For each question, how to work it out, or null where only the answer helps. */
  solutions?: (Solution[] | null)[];
}

/** It comes with the explanations of its topics instead of solutions (the owner's wish). */
export interface PrintedQuiz extends QuizSummary {
  questions: TestReview["questions"];
}

/** On the server too. */
export const MOST_QUIZ_PROBLEMS = 50;
export const MOST_QUIZ_TOPICS = 5;

/** Short enough to tell tests apart, and on all of their pages. */
export const testCode = ({ id }: Pick<PrintSummary, "id">) =>
  id.slice(0, 5).toUpperCase();

/** What this account printed, newest first. */
export const usePrints = () => {
  const user = useUser();
  return useQuery({
    queryKey: ["prints", user?.id],
    queryFn: async () => {
      const { tests, worksheets, locked } = await ask<{
        tests: TestSummary[];
        worksheets: QuizSummary[];
        /** Whether only members can make new ones, and this isn't one. */
        locked: boolean;
      }>("/prints");
      const prints = [...tests, ...worksheets].sort(
        (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
      );
      return { prints, locked };
    },
    enabled: !!user,
    retry: (count, error) => count < 2 && !(error instanceof TournamentRefusal),
  });
};

export type NewPrint =
  | Pick<TestSummary, "subject" | "level">
  /** The level says how hard its problems are. It isn't saved with the quiz. */
  | (Pick<QuizSummary, "topics" | "shuffled"> & { level: Tournament["level"] });

export const useMakePrint = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (print: NewPrint) =>
      ask<PrintedTest | PrintedQuiz>("/prints", {
        ...print,
        figures: FIGURES,
      }),
    onSettled: () => client.invalidateQueries({ queryKey: ["prints"] }),
  });
};

/** For good, with their files. */
export const useDeletePrints = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      // A few at a time, because someone may delete a hundred.
      for (let i = 0; i < ids.length; i += 5)
        await Promise.all(
          ids.slice(i, i + 5).map((id) => ask("/prints/delete", { id })),
        );
    },
    onSettled: () => client.invalidateQueries({ queryKey: ["prints"] }),
  });
};

export const getPrint = (id: string) =>
  ask<PrintedTest | PrintedQuiz>(
    `/prints?id=${id}&figures=${FIGURES.toString()}`,
  );

/**
 * The test or quiz, the answers (with the solutions of a test), the explanations of a quiz's topics,
 * and all together.
 */
export type PrintFile = "test" | "key" | "lessons" | "all";
export const TEST_FILES = ["test", "key", "all"] as const;
export const QUIZ_FILES = ["lessons", "test", "key", "all"] as const;
export const filesOf = ({ subject }: Pick<PrintSummary, "subject">) =>
  subject === "worksheet" ? QUIZ_FILES : TEST_FILES;

/** The PDF as it was stored, zipped, or null if it must be drawn again. */
export const getPrintFile = async (id: string, file: PrintFile) =>
  (await ask<{ pdf?: string | null }>(`/prints?id=${id}&file=${file}`)).pdf ??
  null;

/** Files that are stored already stay as they are. */
export const savePrintFiles = (
  id: string,
  files: Partial<Record<PrintFile, string>>,
) => ask("/prints/files", { id, files });
