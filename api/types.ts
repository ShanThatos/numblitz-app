import { Figure } from "~/lib/figure";

export interface MathProblem {
  name: string;
  question: string;
  choices?: string[];
  answer: string;
  format:
    "number" | "decimal" | "money" | "fraction" | "mixed" | "multiplechoice";
  units: string;
  /** The trick finds the last digits first. Tests don't use it: they start from left to right. */
  rtl: boolean;
  /**
   * The question doesn't say how to write the answer, so 2.5, 5/2 and 2 1/2 are
   * all right. Problems saved before 2026-12-25 don't have it.
   */
  any_form?: boolean;
  /** The exact answer of an estimate, where any whole number within 5% is right. */
  exact?: number;
  /** Only some questions have a drawing. */
  figure?: Figure;
  /**
   * Which numbers a problem with a drawing was made with. Only the server reads
   * it, to solve the problem, because its text doesn't have them.
   */
  made?: unknown;
}

export interface PracticeQuizScoreResult {
  score: number;
  correct: number;
  total: number;
  time: number;
  problems: MathProblem[];
  answers: string[];
  /** Seconds for each answer. Older scores don't have it. */
  times?: number[];
  /** False if the quiz had no clock. Before 2026-12-28 all had one. */
  timed?: boolean;
}
