import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { FIGURES } from "~/lib/figure";
import { Level } from "~/lib/level";
import { AnswerChanges } from "~/lib/tournament/paper";
import { Platform } from "react-native";
import { QuizTopic } from "./prints";
import { ask, RunningTest, TestReview, TournamentRefusal } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

/** Fewer than on paper (the owner's wish). On the server too. */
export const MOST_SCREEN_PROBLEMS = 20;

/** One time that a quiz was taken. */
export interface TakenQuiz {
  entry: string;
  started_at: string;
  finished: boolean;
  /** Null until it is finished. */
  correct: number | null;
  /** How many problems it had. */
  length: number;
}

/** The topics that someone picked. Each time it is taken, it has new problems. */
export interface CustomQuiz {
  id: string;
  topics: QuizTopic[];
  level: Level;
  shuffled: boolean;
  /** Newest first. */
  taken: TakenQuiz[];
}

const canTryAgain = (count: number, error: Error) =>
  count < 2 && !(error instanceof TournamentRefusal);

const QUERY_KEY = "custom-quizzes";

/** What this account saved. The one that was made or taken last comes first. */
export const useCustomQuizzes = () => {
  const user = useUser()?.id;
  return useQueryFocusRefetch({
    queryKey: [QUERY_KEY, user],
    queryFn: async () =>
      (await ask<{ quizzes: CustomQuiz[] }>("/quizzes")).quizzes,
    // Only the website has them.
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

/** For good, with its results. */
export const useDeleteCustomQuiz = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => ask("/quizzes/delete", { id }),
    onSuccess: () => client.invalidateQueries({ queryKey: [QUERY_KEY] }),
  });
};

/** With new problems, unless the student is in the middle of it. */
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
  /** Its id. */
  quiz: string;
  topics: QuizTopic[];
};

export const useCustomQuizReview = (entry: string) => {
  const user = useUser()?.id;
  return useQuery({
    queryKey: ["custom-quiz-review", entry, user],
    queryFn: () => ask<CustomQuizReview>(`/quizzes/review?entry=${entry}`),
    // Only the website has them.
    enabled: !!user && Platform.OS === "web",
    staleTime: Infinity,
    retry: canTryAgain,
  });
};
