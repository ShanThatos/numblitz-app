import { Figure } from "~/lib/figure";

export interface MathProblem {
  name: string;
  question: string;
  choices?: string[];
  answer: string;
  format:
    "number" | "decimal" | "money" | "fraction" | "mixed" | "multiplechoice";
  units: string;
  rtl: boolean;
  any_form?: boolean;
  exact?: number;
  figure?: Figure;
  made?: unknown;
}

export interface PracticeQuizScoreResult {
  score: number;
  correct: number;
  total: number;
  time: number;
  problems: MathProblem[];
  answers: string[];
  times?: number[];
  timed?: boolean;
}
