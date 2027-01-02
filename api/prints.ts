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
  length?: number;
}

export interface TestSummary extends Made {
  subject: Subject;
  level: Tournament["level"];
}

export interface QuizTopic {
  name: string;
  count: number;
}

export interface QuizSummary extends Made {
  subject: "worksheet";
  level: null;
  topics: QuizTopic[];
  shuffled: boolean;
}

export type PrintSummary = TestSummary | QuizSummary;

export interface PrintedTest extends TestSummary {
  questions: TestReview["questions"];
  solutions?: (Solution[] | null)[];
}

export interface PrintedQuiz extends QuizSummary {
  questions: TestReview["questions"];
}

export const MOST_QUIZ_PROBLEMS = 50;
export const MOST_QUIZ_TOPICS = 5;

export const testCode = ({ id }: Pick<PrintSummary, "id">) =>
  id.slice(0, 5).toUpperCase();

export const usePrints = () => {
  const user = useUser();
  return useQuery({
    queryKey: ["prints", user?.id],
    queryFn: async () => {
      const { tests, worksheets, locked } = await ask<{
        tests: TestSummary[];
        worksheets: QuizSummary[];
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

export const useDeletePrints = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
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

export type PrintFile = "test" | "key" | "lessons" | "all";
export const TEST_FILES = ["test", "key", "all"] as const;
export const QUIZ_FILES = ["lessons", "test", "key", "all"] as const;
export const filesOf = ({ subject }: Pick<PrintSummary, "subject">) =>
  subject === "worksheet" ? QUIZ_FILES : TEST_FILES;

export const getPrintFile = async (id: string, file: PrintFile) =>
  (await ask<{ pdf?: string | null }>(`/prints?id=${id}&file=${file}`)).pdf ??
  null;

export const savePrintFiles = (
  id: string,
  files: Partial<Record<PrintFile, string>>,
) => ask("/prints/files", { id, files });
