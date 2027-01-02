import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { check } from "~/lib/check";
import { supabase } from "~/lib/clients";
import { FIGURES } from "~/lib/figure";
import { Level } from "~/lib/level";
import { NoAnswer, Refusal, request } from "~/lib/requests";
import { AnswerChanges } from "~/lib/tournament/paper";
import { Solutions } from "~/lib/trickPage";
import * as z from "zod/mini";
import { Trick } from "./tricks";
import { MathProblem } from "./types";
import { useQueryFocusRefetch } from "./utils";

export const TournamentStudent = z.object({
  name: z.string(),
  grade: z.number(),
});
export type TournamentStudent = z.infer<typeof TournamentStudent>;

export const Subject = z.enum(["number_sense", "math"]);
export type Subject = z.infer<typeof Subject>;

/** One test of a competition. All tests of a competition open at the same time. */
export const Tournament = z.object({
  id: z.string(),
  title: z.string(),
  subject: Subject,
  level: Level,
  questions: z.number(),
  minutes: z.number(),
  opens_at: z.string(),
  /** The last moment to start. */
  closes_at: z.string(),
  results_at: z.string(),
  members_only: z.boolean(),
  /** Whether it is for the student's grade. */
  suits: z.boolean(),
  /** The student's test, once started. */
  entry: z.nullable(
    z.object({
      id: z.string(),
      finished: z.boolean(),
      score: z.nullable(z.number()),
    }),
  ),
});
export type Tournament = z.infer<typeof Tournament>;

const SentProblem = z.extend(
  z.omit(MathProblem, { name: true, answer: true, choices: true }),
  { choices: z.nullable(z.array(z.string())) },
);

/** What each answer adds. General math takes nothing off for a skipped question. */
const Points = z.object({
  right: z.number(),
  wrong: z.number(),
  skipped: z.number(),
});
export type Points = z.infer<typeof Points>;

export const RunningTest = z.object({
  entry: z.string(),
  milliseconds_left: z.number(),
  /** Up to the last question with an answer. The ones before it can be empty. */
  answers: z.array(z.string()),
  /** Spent on each question so far. Empty at the start. */
  seconds: z.array(z.number()),
  points: Points,
  questions: z.array(z.extend(SentProblem, { estimate: z.boolean() })),
});
export type RunningTest = z.infer<typeof RunningTest>;

const TestMark = z.enum(["right", "wrong", "skipped", "not reached"]);
export type TestMark = z.infer<typeof TestMark>;

const Score = z.object({
  /** Null for a practice test. */
  contest: z.nullable(z.string()),
  title: z.string(),
  score: z.number(),
  points: Points,
});

/** What a student gets once the results are out. */
export const TestReview = z.extend(Score, {
  out: z.literal(true),
  right: z.number(),
  /** Wrong or skipped. */
  missed: z.number(),
  reached: z.number(),
  marks: z.array(TestMark),
  /** The trick for each question, "estimate" or "warmup". */
  tricks: z.array(z.string()),
  questions: z.array(
    z.extend(SentProblem, {
      name: z.string(),
      answer: z.string(),
      exact: z.optional(z.number()),
    }),
  ),
  answers: z.array(z.string()),
  /** In seconds, from start to finish. */
  time: z.optional(z.number()),
  /** For each question. Empty for tests from before December 27, 2026. */
  seconds: z.optional(z.array(z.number())),
  solutions: z.optional(Solutions),
});
export type TestReview = z.infer<typeof TestReview>;

/** Until the results are out, there is only the score. */
const MaybeReview = z.discriminatedUnion("out", [
  TestReview,
  z.extend(Score, { out: z.literal(false), results_at: z.string() }),
]);

const Ranking = z.object({
  title: z.string(),
  level: Level,
  /** Best first. */
  entries: z.array(
    z.object({
      /** Only the first name and an initial. */
      name: z.string(),
      grade: z.number(),
      score: z.number(),
      /** What breaks a tie. In general math only wrong answers count, not skipped ones. */
      missed: z.number(),
      you: z.boolean(),
    }),
  ),
});
export type Ranking = z.infer<typeof Ranking>;

export const messageFor = (error: unknown) =>
  !error
    ? ""
    : error instanceof Refusal
      ? `${error.message}.`
      : "That didn’t work. Check your internet connection and try again.";

type FunctionName = "contest" | "membership" | "tutor";

const askFunction = async <S extends z.core.$ZodType>(
  name: FunctionName,
  path: string,
  schema: S,
  body?: unknown,
): Promise<z.output<S>> => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const response = await request(
    `${process.env.EXPO_PUBLIC_SUPABASE_API_URL ?? ""}/functions/v1/${name}${path}`,
    {
      method: body ? "POST" : "GET",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  const answer: unknown = await response.json();
  if (!response.ok)
    throw new Refusal(
      z.safeParse(Detail, answer).data?.detail,
      response.status,
    );
  return check(schema, answer, `${name}${path.split("?")[0]}`);
};
const Detail = z.object({ detail: z.string() });

/** Every request can be sent twice without harm, so all of them are tried again. */
export const ask = <S extends z.core.$ZodType>(
  path: string,
  schema: S,
  body?: unknown,
) => askFunction("contest", path, schema, body);

/** For a request whose answer only says that it worked. */
export const tell = (path: string, body: unknown) =>
  ask(path, z.unknown(), body);

export const askMembership = <S extends z.core.$ZodType>(
  path: string,
  schema: S,
  body?: unknown,
) => askFunction("membership", path, schema, body);

export const askTutor = async <S extends z.core.$ZodType>(
  path: string,
  schema: S,
  body?: unknown,
) => {
  try {
    return await askFunction("tutor", path, schema, body);
  } catch (error) {
    // Sent twice, the tutor would answer twice.
    if (body && error instanceof NoAnswer)
      throw new Error(error.message, { cause: error });
    throw error;
  }
};

const SentId = z.object({ id: z.string() });

/** Emails a code that signs in, also for the first time. */
export const sendCode = (to: { email: string }) => ask("/code", SentId, to);

/** Null if the browser was signed in already. */
const Entered = z.object({ token: z.nullable(z.string()) });

/** Signs in. */
export const enterCode = async (id: string, code: string) => {
  const { token } = await ask("/enter", Entered, { id, code });
  if (token) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: token,
      type: "email",
    });
    if (error) throw error;
  }
};

/** Gives the account the membership for free, until a date. */
export const redeemAccessCode = (code: string) => tell("/access", { code });

const setMail = (token: string, stop: boolean) =>
  ask(
    `/${stop ? "mail-stop" : "mail-allow"}?token=${token}`,
    z.object({ stopped: z.boolean() }),
    {},
  );

/** Stops the emails about competitions at once, and can allow them again. */
export const useMail = (token: string) => {
  const client = useQueryClient();
  const queryKey = ["mail-stop", token];
  const stopped = useQuery({
    queryKey,
    queryFn: () => setMail(token, true),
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
  ask("/start", RunningTest, { contest, figures: FIGURES });

/** For members. Goes on with the one that is running, if there is one. */
export const startPracticeTest = () =>
  ask("/practice", RunningTest, { figures: FIGURES });

/** The same in general math. */
export const startMathPracticeTest = () =>
  ask("/practice", RunningTest, { subject: "math", figures: FIGURES });

/** Only new and changed answers are sent, so that a second device can't wipe any. */
export const saveTest = (
  entry: string,
  changes: AnswerChanges,
  /** Spent on each question so far. */
  seconds: number[],
) => tell("/save", { entry, changes, seconds });

export const finishTest = (
  entry: string,
  changes: AnswerChanges,
  seconds: number[],
) => tell("/finish", { entry, changes, seconds });

const TournamentList = z.object({
  member: z.boolean(),
  /** When free access ends. Null without free access. */
  free_until: z.nullable(z.string()),
  student: z.nullable(TournamentStudent),
  contests: z.array(Tournament),
  math_contests: z.array(Tournament),
});

export const useTournaments = () => {
  const user = useUser();
  return useQueryFocusRefetch({
    queryKey: ["tournaments", user?.id],
    queryFn: async () => {
      const { math_contests: math, ...list } = await ask("", TournamentList);
      return { ...list, contests: [...list.contests, ...math] };
    },
  });
};

export const useTestReview = (entry: string) => {
  const user = useUser();
  return useQuery({
    queryKey: ["test-review", entry, user?.id],
    queryFn: () => ask(`/review?entry=${entry}`, MaybeReview),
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
    queryFn: () => ask(`/ranking?contest=${contest ?? ""}`, Ranking),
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
