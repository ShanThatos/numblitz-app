import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { FIGURES } from "~/lib/figure";
import { Level } from "~/lib/level";
import { AnswerChanges } from "~/lib/tournament/paper";
import { Platform } from "react-native";
import * as z from "zod/mini";
import { QuizTopic } from "./prints";
import { ask, RunningTest, tell, TestReview } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

export const MOST_SCREEN_PROBLEMS = 20;

const TakenQuiz = z.object({
  entry: z.string(),
  started_at: z.string(),
  finished: z.boolean(),
  correct: z.nullable(z.number()),
  length: z.number(),
});
export type TakenQuiz = z.infer<typeof TakenQuiz>;

const CustomQuiz = z.object({
  id: z.string(),
  topics: z.array(QuizTopic),
  level: Level,
  shuffled: z.boolean(),
  taken: z.array(TakenQuiz),
});
export type CustomQuiz = z.infer<typeof CustomQuiz>;

const QUERY_KEY = "custom-quizzes";

export const useCustomQuizzes = () => {
  const user = useUser()?.id;
  return useQueryFocusRefetch({
    queryKey: [QUERY_KEY, user],
    queryFn: async () =>
      (await ask("/quizzes", z.object({ quizzes: z.array(CustomQuiz) })))
        .quizzes,
    enabled: !!user && Platform.OS === "web",
  });
};

export const useSaveCustomQuiz = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (quiz: Pick<CustomQuiz, "topics" | "level" | "shuffled">) =>
      ask("/quizzes", z.object({ id: z.string() }), quiz),
    onSettled: () => client.invalidateQueries({ queryKey: [QUERY_KEY] }),
  });
};

export const useDeleteCustomQuiz = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tell("/quizzes/delete", { id }),
    onSuccess: () => client.invalidateQueries({ queryKey: [QUERY_KEY] }),
  });
};

const StartedQuiz = z.pick(RunningTest, {
  entry: true,
  answers: true,
  questions: true,
});

export const startCustomQuiz = (id: string) =>
  ask("/quizzes/start", StartedQuiz, {
    id,
    figures: FIGURES,
  });

export const saveCustomQuiz = (entry: string, changes: AnswerChanges) =>
  tell("/quizzes/save", { entry, changes });

export const finishCustomQuiz = (entry: string, changes: AnswerChanges) =>
  tell("/quizzes/finish", { entry, changes });

const CustomQuizReview = z.extend(
  z.pick(TestReview, {
    right: true,
    missed: true,
    marks: true,
    tricks: true,
    questions: true,
    answers: true,
    solutions: true,
  }),
  { quiz: z.string(), topics: z.array(QuizTopic) },
);
export type CustomQuizReview = z.infer<typeof CustomQuizReview>;

export const useCustomQuizReview = (entry: string) => {
  const user = useUser()?.id;
  return useQuery({
    queryKey: ["custom-quiz-review", entry, user],
    queryFn: () => ask(`/quizzes/review?entry=${entry}`, CustomQuizReview),
    enabled: !!user && Platform.OS === "web",
    staleTime: Infinity,
  });
};
