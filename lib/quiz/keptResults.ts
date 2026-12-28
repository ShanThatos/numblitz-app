import { MathProblem } from "~/api/types";
import { QuizResult } from "~/components/screens/quiz/QuizView";
import { Platform } from "react-native";

const KEY = "quiz-results";
const KEEP_FOR_MS = 30 * 60_000;

export interface Quiz {
  /** Each quiz on this page has its own. */
  number: number;
  problems: MathProblem[];
  isPractice: boolean;
  /** Whether this page's quizzes have a clock. Practice never does. */
  timed: boolean;
  startedAt: number;
  /** Before this quiz, so that the results can compare. */
  oldBest?: number;
}

export interface FinishedQuiz {
  quiz: Quiz;
  result: QuizResult & { time: number };
  /** Whether the account has the score, so that it isn't saved twice. */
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

/**
 * Keeps the results on the website while they are on the screen, in case the page is loaded
 * again. The browser tab has them, and nobody else.
 */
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

/** The results that were on this page before it was loaded again. Gives them once. */
export const takeKeptResults = (): FinishedQuiz | null => {
  const kept = atStart;
  atStart = null;
  return kept && Date.now() - kept.at < KEEP_FOR_MS ? kept : null;
};
