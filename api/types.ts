import { Figure } from "~/lib/figure";
import * as z from "zod/mini";

export const Level = z.enum(["elementary", "middle"]);
export type Level = z.infer<typeof Level>;

export const MathProblem = z.object({
  name: z.string(),
  question: z.string(),
  choices: z.nullish(z.array(z.string())),
  answer: z.string(),
  format: z.enum([
    "number",
    "decimal",
    "money",
    "fraction",
    "mixed",
    "multiplechoice",
  ]),
  units: z.string(),
  rtl: z.boolean(),
  any_form: z.optional(z.boolean()),
  exact: z.optional(z.number()),
  figure: z.optional(Figure),
  made: z.optional(z.unknown()),
});
export type MathProblem = z.infer<typeof MathProblem>;

export const PracticeQuizScoreResult = z.object({
  score: z.number(),
  correct: z.number(),
  total: z.number(),
  time: z.number(),
  problems: z.array(MathProblem),
  answers: z.array(z.string()),
  times: z.optional(z.array(z.number())),
  timed: z.optional(z.boolean()),
});
export type PracticeQuizScoreResult = z.infer<typeof PracticeQuizScoreResult>;
