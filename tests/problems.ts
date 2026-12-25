import { MathProblem } from "~/api/types";

export const makeProblem = (
  overrides: Partial<MathProblem> = {},
): MathProblem => ({
  name: "test",
  question: "$2 + 3 =$",
  answer: "$5$",
  format: "number",
  units: "",
  rtl: false,
  any_form: false,
  ...overrides,
});
