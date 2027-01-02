import { MathProblem } from "~/api/types";
import { readJson } from "~/lib/check";
import { Platform } from "react-native";
import * as z from "zod/mini";

const KEY = "quiz-scores";
const KEEP_FOR_MS = 30 * 60_000;

const Quiz = z.object({
  number: z.number(),
  problems: z.array(MathProblem),
  timed: z.boolean(),
  startedAt: z.number(),
  oldBest: z.optional(z.number()),
});
export type Quiz = z.infer<typeof Quiz>;

const FinishedQuiz = z.object({
  quiz: Quiz,
  result: z.object({
    answers: z.array(z.string()),
    times: z.array(z.number()),
    reason: z.enum(["end", "time"]),
    time: z.number(),
  }),
  isSaved: z.boolean(),
});
export type FinishedQuiz = z.infer<typeof FinishedQuiz>;

const Kept = z.extend(FinishedQuiz, { page: z.string(), at: z.number() });

const isWebsite = Platform.OS === "web" && typeof window !== "undefined";

const read = () => {
  try {
    return readJson(Kept, sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
};

export const keepResults = (finished: FinishedQuiz) => {
  if (!isWebsite) return;
  const page = window.location.pathname;
  try {
    sessionStorage.setItem(
      KEY,
      JSON.stringify({ ...finished, page, at: Date.now() }),
    );
  } catch {
    // The results are still on the screen.
  }
};

export const forgetResults = () => {
  if (!isWebsite) return;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // There are none then.
  }
};

/** Read when the website starts, because only the page that was loaded may show them. */
let atStart = isWebsite ? read() : null;
if (atStart && atStart.page !== window.location.pathname) {
  atStart = null;
  forgetResults();
}

export const takeKeptResults = (): FinishedQuiz | null => {
  const kept = atStart;
  atStart = null;
  return kept && Date.now() - kept.at < KEEP_FOR_MS ? kept : null;
};
