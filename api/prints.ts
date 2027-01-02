import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { FIGURES } from "~/lib/figure";
import { Level } from "~/lib/level";
import { Solutions } from "~/lib/trickPage";
import * as z from "zod/mini";
import { ask, Subject, tell, TestReview } from "./tournaments";

const Made = z.object({
  id: z.string(),
  created_at: z.string(),
  length: z.optional(z.number()),
});

const TestSummary = z.extend(Made, { subject: Subject, level: Level });
export type TestSummary = z.infer<typeof TestSummary>;

export const QuizTopic = z.object({ name: z.string(), count: z.number() });
export type QuizTopic = z.infer<typeof QuizTopic>;

const QuizSummary = z.extend(Made, {
  subject: z.literal("worksheet"),
  level: z.null(),
  topics: z.array(QuizTopic),
  shuffled: z.boolean(),
});
export type QuizSummary = z.infer<typeof QuizSummary>;

export type PrintSummary = TestSummary | QuizSummary;

const { questions } = TestReview.shape;
const PrintedTest = z.extend(TestSummary, {
  questions,
  solutions: z.optional(Solutions),
});
export type PrintedTest = z.infer<typeof PrintedTest>;

const PrintedQuiz = z.extend(QuizSummary, { questions });
export type PrintedQuiz = z.infer<typeof PrintedQuiz>;

const Printed = z.union([PrintedTest, PrintedQuiz]);
const Prints = z.object({
  tests: z.array(TestSummary),
  worksheets: z.array(QuizSummary),
  locked: z.boolean(),
});

export const MOST_QUIZ_PROBLEMS = 50;
export const MOST_QUIZ_TOPICS = 5;

export const testCode = ({ id }: Pick<PrintSummary, "id">) =>
  id.slice(0, 5).toUpperCase();

export const usePrints = () => {
  const user = useUser();
  return useQuery({
    queryKey: ["prints", user?.id],
    queryFn: async () => {
      const { tests, worksheets, locked } = await ask("/prints", Prints);
      const prints = [...tests, ...worksheets].sort(
        (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
      );
      return { prints, locked };
    },
    enabled: !!user,
  });
};

export type NewPrint =
  | Pick<TestSummary, "subject" | "level">
  | (Pick<QuizSummary, "topics" | "shuffled"> & { level: Level });

export const useMakePrint = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (print: NewPrint) =>
      ask("/prints", Printed, {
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
          ids.slice(i, i + 5).map((id) => tell("/prints/delete", { id })),
        );
    },
    onSettled: () => client.invalidateQueries({ queryKey: ["prints"] }),
  });
};

export const getPrint = (id: string) =>
  ask(`/prints?id=${id}&figures=${FIGURES.toString()}`, Printed);

export type PrintFile = "test" | "key" | "lessons" | "all";
export const TEST_FILES = ["test", "key", "all"] as const;
export const QUIZ_FILES = ["lessons", "test", "key", "all"] as const;
export const filesOf = ({ subject }: Pick<PrintSummary, "subject">) =>
  subject === "worksheet" ? QUIZ_FILES : TEST_FILES;

const StoredFile = z.object({ pdf: z.nullish(z.string()) });

export const getPrintFile = async (id: string, file: PrintFile) =>
  (await ask(`/prints?id=${id}&file=${file}`, StoredFile)).pdf ?? null;

export const savePrintFiles = (
  id: string,
  files: Partial<Record<PrintFile, string>>,
) => tell("/prints/files", { id, files });
