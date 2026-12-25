import { useQuery } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { fetchWithRetry } from "~/lib/fetchWithRetry";
import { Trick } from "./tricks";
import { MathProblem } from "./types";
import { useQueryFocusRefetch } from "./utils";

/** Each account has one student. */
export interface TournamentStudent {
  name: string;
  grade: number;
  /** The parent's. */
  email: string;
  /** Whether the parent said yes. */
  agreed: boolean;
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
  /** Whether it is for the student's grade. */
  suits: boolean;
  /** The student's test, once started. */
  entry: { id: string; finished: boolean; score: number | null } | null;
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
  title: string;
  results_at: string;
  score: number;
  right: number;
  /** Wrong or skipped. */
  missed: number;
  reached: number;
  /** This and the lists below stay empty until the results are out. */
  marks: TestMark[];
  /** The trick for each question, "estimate" or "warmup". */
  tricks: string[];
  questions: (SentProblem & { name: string; answer: string; exact?: number })[];
  answers: string[];
}

export interface Ranking {
  title: string;
  level: Tournament["level"];
  /** Best first. */
  entries: {
    /** Only the first name and an initial. */
    name: string;
    grade: number;
    score: number;
    missed: number;
    you: boolean;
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

export type SignUp = Pick<TournamentStudent, "name" | "grade" | "email">;

/** The parent then gets an email that asks for permission. */
export const signUpStudent = (student: SignUp) => ask("/student", student);

export const askParentAgain = () => ask("/ask", {});

/** These two are for the parent, whose email has the token. */
export const givePermission = (token: string) => ask("/permission", { token });

export const forgetStudent = (token: string) => ask("/forget", { token });

export const usePermission = (token: string) =>
  useQuery({
    queryKey: ["permission", token],
    queryFn: () =>
      ask<Pick<TournamentStudent, "name" | "grade" | "agreed">>(
        `/permission?token=${token}`,
      ),
    retry: (count, error) => count < 2 && !(error instanceof TournamentRefusal),
  });

export const startTest = (contest: string) =>
  ask<RunningTest>("/start", { contest });

export const saveTest = (entry: string, answers: string[]) =>
  ask("/save", { entry, answers });

export const finishTest = (entry: string, answers: string[]) =>
  ask("/finish", { entry, answers });

interface TournamentList {
  member: boolean;
  /** Whether students can sign up. */
  open: boolean;
  student: TournamentStudent | null;
  contests: Tournament[];
}

export const useTournaments = () => {
  const user = useUser();
  return useQueryFocusRefetch({
    queryKey: ["tournaments", user?.id],
    queryFn: () => ask<TournamentList>(""),
    // The parent may say yes on another device.
    refetchInterval: ({ state }) =>
      state.data?.student?.agreed === false ? 10_000 : false,
  });
};

export const useTestReview = (entry: string) => {
  const user = useUser();
  return useQuery({
    queryKey: ["test-review", entry, user?.id],
    queryFn: () => ask<TestReview>(`/review?entry=${entry}`),
    enabled: !!user,
    // Nothing changes once the answers are there.
    staleTime: ({ state }) => (state.data?.questions.length ? Infinity : 0),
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
