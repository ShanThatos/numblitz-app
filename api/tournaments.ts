import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { fetchWithRetry } from "~/lib/fetchWithRetry";
import { FIGURES } from "~/lib/figure";
import { AnswerChanges } from "~/lib/tournament/paper";
import { Solution } from "~/lib/trickPage";
import { store } from "~/modules/store";
import { Platform } from "react-native";
import { Trick } from "./tricks";
import { MathProblem } from "./types";
import { useQueryFocusRefetch } from "./utils";

/** Each account has one student, signed up by a parent. */
export interface TournamentStudent {
  name: string;
  grade: number;
}

export type Subject = "number_sense" | "math";

/** One test of a competition. All tests of a competition open at the same time. */
export interface Tournament {
  id: string;
  title: string;
  subject: Subject;
  level: "elementary" | "middle";
  questions: number;
  minutes: number;
  opens_at: string;
  /** The last moment to start. */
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
  /** Up to the last question with an answer. The ones before it can be empty. */
  answers: string[];
  /** Spent on each question so far. Empty at the start. */
  seconds: number[];
  points: Points;
  questions: (SentProblem & { estimate: boolean })[];
}

export type TestMark = "right" | "wrong" | "skipped" | "not reached";

/** What each answer adds. General math takes nothing off for a skipped question. */
export interface Points {
  right: number;
  wrong: number;
  skipped: number;
}

interface Score {
  /** Null for a practice test. */
  contest: string | null;
  title: string;
  score: number;
  points: Points;
}

/** What a student gets once the results are out. */
export interface TestReview extends Score {
  out: true;
  right: number;
  /** Wrong or skipped. */
  missed: number;
  reached: number;
  marks: TestMark[];
  /** The trick for each question, "estimate" or "warmup". */
  tricks: string[];
  questions: (SentProblem & { name: string; answer: string; exact?: number })[];
  answers: string[];
  /** In seconds, from start to finish. */
  time?: number;
  /** For each question. Empty for tests from before December 27, 2026. */
  seconds?: number[];
  /** For each question, how to work it out, or null where only the answer helps. */
  solutions?: (Solution[] | null)[];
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
    /** What breaks a tie. In general math only wrong answers count, not skipped ones. */
    missed: number;
    you: boolean;
  }[];
}

/** The server said no, such as when a tournament has closed. */
export class TournamentRefusal extends Error {
  constructor(
    message: string | undefined,
    readonly status: number,
  ) {
    super(message);
  }
}

export const messageFor = (error: unknown) =>
  error instanceof TournamentRefusal
    ? `${error.message}.`
    : "That didn’t work. Check your internet connection and try again.";

const askFunction = async <T>(
  name: "contest" | "membership" | "tutor",
  path: string,
  body?: unknown,
  waits?: number[],
): Promise<T> => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const response = await fetchWithRetry(
    `${process.env.EXPO_PUBLIC_SUPABASE_API_URL ?? ""}/functions/v1/${name}${path}`,
    {
      method: body ? "POST" : "GET",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && { "Content-Type": "application/json" }),
        // What was paid on the website counts only in an app that sells it too, as Apple asks.
        ...(Platform.OS !== "web" && {
          "x-numblitz-app": store ? "ios-store" : Platform.OS,
        }),
      },
      body: body ? JSON.stringify(body) : undefined,
    },
    waits,
  );
  const answer = (await response.json()) as T & { detail?: string };
  if (!response.ok) throw new TournamentRefusal(answer.detail, response.status);
  return answer;
};

/** Every request can be sent twice without harm, so all of them are tried again. */
export const ask = <T>(path: string, body?: unknown) =>
  askFunction<T>("contest", path, body);

export const askMembership = <T>(path: string, body?: unknown) =>
  askFunction<T>("membership", path, body);

/** Never tried again by itself, because the tutor would answer twice. */
export const askTutor = <T>(path: string, body?: unknown) =>
  askFunction<T>("tutor", path, body, body ? [] : undefined);

/** The email is the parent's. */
export type SignUp = TournamentStudent & { email: string };

/** Emails a code that signs the student up, or that signs in if there is no student. */
export const sendCode = (to: SignUp | { email: string }) =>
  ask<{ id: string }>("/code", to);

/** Signs in, and gives the name of the account's student. */
export const enterCode = async (id: string, code: string) => {
  const { token, student } = await ask<{
    /** Null if the browser was signed in already. */
    token: string | null;
    student: string | null;
  }>("/enter", { id, code });
  if (token) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: token,
      type: "email",
    });
    if (error) throw error;
  }
  return student;
};

/** Gives the account the membership for free, until a date. */
export const redeemAccessCode = (code: string) => ask("/access", { code });

/** These two are for the parent, whose email has the token. */
export const forgetStudent = (token: string) => ask("/forget", { token });

export const usePermission = (token: string) =>
  useQuery({
    queryKey: ["permission", token],
    queryFn: () => ask<TournamentStudent>(`/permission?token=${token}`),
    retry: (count, error) => count < 2 && !(error instanceof TournamentRefusal),
  });

const setMail = (token: string, stop: boolean) =>
  ask<{ stopped: boolean }>(
    `/${stop ? "mail-stop" : "mail-allow"}?token=${token}`,
    {},
  );

/** Stops the emails about competitions at once, and can allow them again. */
export const useMail = (token: string) => {
  const client = useQueryClient();
  const queryKey = ["mail-stop", token];
  const stopped = useQuery({
    queryKey,
    queryFn: () => setMail(token, true),
    retry: (count, error) => count < 2 && !(error instanceof TournamentRefusal),
    // Asking again would stop emails that were just allowed.
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const change = useMutation({
    mutationFn: (stop: boolean) => setMail(token, stop),
    onSuccess: (result) => {
      client.setQueryData(queryKey, result);
    },
  });
  return { stopped, change };
};

export const startTest = (contest: string) =>
  ask<RunningTest>("/start", { contest, figures: FIGURES });

/** For members. Goes on with the one that is running, if there is one. */
export const startPracticeTest = () =>
  ask<RunningTest>("/practice", { figures: FIGURES });

/** The same in general math. */
export const startMathPracticeTest = () =>
  ask<RunningTest>("/practice", { subject: "math", figures: FIGURES });

/** Only new and changed answers are sent, so that a second device can't wipe any. */
export const saveTest = (
  entry: string,
  changes: AnswerChanges,
  /** Spent on each question so far. */
  seconds: number[],
) => ask("/save", { entry, changes, seconds });

export const finishTest = (
  entry: string,
  changes: AnswerChanges,
  seconds: number[],
) => ask("/finish", { entry, changes, seconds });

interface TournamentList {
  member: boolean;
  /** When free access ends. Null without free access. */
  free_until: string | null;
  /** Whether students can sign up. */
  open: boolean;
  student: TournamentStudent | null;
  /** Number sense first. */
  contests: Tournament[];
}

export const useTournaments = () => {
  const user = useUser();
  return useQueryFocusRefetch({
    queryKey: ["tournaments", user?.id],
    queryFn: async () => {
      const { math_contests: math, ...list } = await ask<
        TournamentList & { math_contests: Tournament[] }
      >("");
      return { ...list, contests: [...list.contests, ...math] };
    },
  });
};

export const useTestReview = (entry: string) => {
  const user = useUser();
  return useQuery({
    queryKey: ["test-review", entry, user?.id],
    queryFn: () =>
      // Until the results are out, there is only the score.
      ask<TestReview | (Score & { out: false; results_at: string })>(
        `/review?entry=${entry}`,
      ),
    enabled: !!user,
    // Nothing changes once the results are out.
    staleTime: ({ state }) => (state.data?.out ? Infinity : 0),
    refetchInterval: ({ state }) =>
      state.data?.out === false ? 30_000 : false,
  });
};

export const useRanking = (
  contest: string | null | undefined,
  isOut: boolean,
) => {
  const user = useUser();
  return useQuery({
    queryKey: ["ranking", contest, user?.id],
    queryFn: () => ask<Ranking>(`/ranking?contest=${contest ?? ""}`),
    enabled: isOut && !!contest && !!user,
  });
};

export type MissedTrick = Pick<
  Trick,
  "name" | "category_name" | "title" | "typing"
>;

/** The pages of the tricks behind some questions. */
export const useMissedTricks = (names: string[]) =>
  useQuery({
    queryKey: ["missed-tricks", names],
    queryFn: async () =>
      (
        await supabase
          .from("tricks_view")
          .select("name, category_name, title, typing")
          .in("name", names)
          .throwOnError()
      ).data as unknown as MissedTrick[],
    enabled: names.length > 0,
  });
