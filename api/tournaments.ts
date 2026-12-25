import { useQuery } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { fetchWithRetry } from "~/lib/fetchWithRetry";
import { Trick } from "./tricks";
import { MathProblem } from "./types";
import { useQueryFocusRefetch } from "./utils";

export interface TournamentStudent {
  id: string;
  nickname: string;
  grade: number;
  /** The student's test, once started. */
  entry: string | null;
  finished: boolean;
  score: number | null;
}

export interface Tournament {
  id: string;
  title: string;
  level: "elementary" | "middle";
  questions: number;
  minutes: number;
  opens_at: string;
  closes_at: string;
  results_at: string;
  members_only: boolean;
  /** This account's own, in the right grades. */
  students: TournamentStudent[];
}

/** Multiple choice problems have choices, and the others have null. */
type SentProblem = Omit<MathProblem, "name" | "answer" | "choices"> & {
  choices: string[] | null;
};

export interface RunningTest {
  entry: string;
  milliseconds_left: number;
  answers: string[];
  questions: (SentProblem & { estimate: boolean })[];
}

export type TestMark = "right" | "wrong" | "skipped" | "not reached";

export interface TestReview {
  contest: string;
  student: string;
  title: string;
  results_at: string;
  score: number;
  right: number;
  /** Wrong or skipped. */
  missed: number;
  reached: number;
  marks: TestMark[];
  /** The trick for each question, or "estimate". */
  tricks: string[];
  questions: (SentProblem & { name: string; answer: string; exact?: number })[];
  answers: string[];
}

export interface Ranking {
  title: string;
  level: Tournament["level"];
  /** Best first. */
  entries: {
    nickname: string;
    grade: number;
    score: number;
    missed: number;
    /** Only for this account's own students. */
    student: string | null;
  }[];
}

/** The server said no, such as when a tournament has closed. */
export class TournamentRefusal extends Error {}

/** Every request can be sent twice without harm, so all of them are tried again. */
const ask = async <T>(path: string, body?: unknown): Promise<T> => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const response = await fetchWithRetry(
    `${process.env.EXPO_PUBLIC_SUPABASE_API_URL ?? ""}/functions/v1/contest${path}`,
    {
      method: body ? "POST" : "GET",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  const answer = (await response.json()) as T & { detail?: string };
  if (!response.ok) throw new TournamentRefusal(answer.detail);
  return answer;
};

export const startTest = (contest: string, student: string) =>
  ask<RunningTest>("/start", { contest, student });

export const saveTest = (entry: string, answers: string[]) =>
  ask("/save", { entry, answers });

export const finishTest = (entry: string, answers: string[]) =>
  ask("/finish", { entry, answers });

export const useTournaments = () => {
  const user = useUser();
  return useQueryFocusRefetch({
    queryKey: ["tournaments", user?.id],
    queryFn: () => ask<{ member: boolean; contests: Tournament[] }>(""),
  });
};

export const useTestReview = (entry: string) => {
  const user = useUser();
  return useQuery({
    queryKey: ["test-review", entry, user?.id],
    queryFn: () => ask<TestReview>(`/review?entry=${entry}`),
    enabled: !!user,
    // A graded test never changes.
    staleTime: Infinity,
  });
};

export const useRanking = (contest: string | undefined, isOut: boolean) => {
  const user = useUser();
  return useQuery({
    queryKey: ["ranking", contest, user?.id],
    queryFn: () => ask<Ranking>(`/ranking?contest=${contest ?? ""}`),
    enabled: isOut && !!contest && !!user,
  });
};

export type MissedTrick = Pick<
  Trick,
  "name" | "category_name" | "title" | "typing" | "lesson"
>;

/** The pages of the tricks behind some questions. */
export const useMissedTricks = (names: string[]) =>
  useQuery({
    queryKey: ["missed-tricks", names],
    queryFn: async () =>
      (
        await supabase
          .from("tricks_view")
          .select("name, category_name, title, typing, lesson")
          .in("name", names)
          .throwOnError()
      ).data as unknown as MissedTrick[],
    enabled: names.length > 0,
  });
