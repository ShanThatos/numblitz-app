import { MathProblem } from "~/api/types";
import { isCorrectAnswer } from "~/lib/answers";
import { isSkipped } from "./input";

export type Mark = "right" | "wrong" | "skipped";

/** Problems the learner never got to count as skipped. */
export const gradeQuiz = (problems: MathProblem[], answers: string[]) => {
  const marks = problems.map(({ answer }, i): Mark => {
    const given = answers[i] as string | undefined;
    if (given === undefined || isSkipped(given)) return "skipped";
    return isCorrectAnswer(given, answer) ? "right" : "wrong";
  });
  const count = (mark: Mark) => marks.filter((x) => x === mark).length;
  const right = count("right");
  return {
    marks,
    right,
    wrong: count("wrong"),
    skipped: count("skipped"),
    score: (right * 100) / problems.length,
  };
};
