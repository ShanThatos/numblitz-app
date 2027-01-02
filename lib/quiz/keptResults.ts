import { MathProblem } from "~/api/types";
import { QuizResult } from "~/components/screens/quiz/QuizView";
import { Platform } from "react-native";

const KEY = "quiz-scores";
const KEEP_FOR_MS = 30 * 60_000;

export interface Quiz {
  number: number;
  problems: MathProblem[];
  timed: boolean;
  startedAt: number;
  oldBest?: number;
}

export interface FinishedQuiz {
  quiz: Quiz;
  result: QuizResult & { time: number };
  isSaved: boolean;
}

type Kept = FinishedQuiz & { page: string; at: number };

const isWebsite = Platform.OS === "web" && typeof window !== "undefined";

const read = (): Kept | null => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Kept | null;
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
