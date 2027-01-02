import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { FIGURES } from "~/lib/figure";
import { Level } from "~/lib/level";
import { AnswerChanges } from "~/lib/tournament/paper";
import { Platform } from "react-native";
import { QuizTopic } from "./prints";
import { ask, RunningTest, TestReview, TournamentRefusal } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

export const MOST_SCREEN_PROBLEMS = 20;

export interface TakenQuiz {
  entry: string;
  started_at: string;
  finished: boolean;
  correct: number | null;
  length: number;
}

export interface CustomQuiz {
  id: string;
  topics: QuizTopic[];
  level: Level;
  shuffled: boolean;
  taken: TakenQuiz[];
}

const canTryAgain = (count: number, error: Error) =>
  count < 2 && !(error instanceof TournamentRefusal);

const QUERY_KEY = "custom-quizzes";

export const useCustomQuizzes = () => {
  const user = useUser()?.id;
  return useQueryFocusRefetch({
    queryKey: [QUERY_KEY, user],
    queryFn: async () =>
      (await ask<{ quizzes: CustomQuiz[] }>("/quizzes")).quizzes,
    enabled: !!user && Platform.OS === "web",
    retry: canTryAgain,
  });
};

export const useSaveCustomQuiz = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (quiz: Pick<CustomQuiz, "topics" | "level" | "shuffled">) =>
      ask<{ id: string }>("/quizzes", quiz),
    onSettled: () => client.invalidateQueries({ queryKey: [QUERY_KEY] }),
  });
};

export const useDeleteCustomQuiz = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => ask("/quizzes/delete", { id }),
    onSuccess: () => client.invalidateQueries({ queryKey: [QUERY_KEY] }),
  });
};

export const startCustomQuiz = (id: string) =>
  ask<Pick<RunningTest, "entry" | "answers" | "questions">>("/quizzes/start", {
    id,
    figures: FIGURES,
  });

export const saveCustomQuiz = (entry: string, changes: AnswerChanges) =>
  ask("/quizzes/save", { entry, changes });

export const finishCustomQuiz = (entry: string, changes: AnswerChanges) =>
  ask("/quizzes/finish", { entry, changes });

export type CustomQuizReview = Pick<
  TestReview,
  | "right"
  | "missed"
  | "marks"
  | "tricks"
  | "questions"
  | "answers"
  | "solutions"
> & {
  quiz: string;
  topics: QuizTopic[];
};

export const useCustomQuizReview = (entry: string) => {
  const user = useUser()?.id;
  return useQuery({
    queryKey: ["custom-quiz-review", entry, user],
    queryFn: () => ask<CustomQuizReview>(`/quizzes/review?entry=${entry}`),
    enabled: !!user && Platform.OS === "web",
    staleTime: Infinity,
    retry: canTryAgain,
  });
};
