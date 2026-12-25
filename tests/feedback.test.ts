import { wrongDigits } from "~/lib/quiz/feedback";
import { gradeQuiz } from "~/lib/quiz/grade";
import { makeProblem } from "./problems";

test("grades every problem, and unanswered ones as skipped", () => {
  const problems = [1, 2, 3, 4, 5].map(() => makeProblem());
  expect(gradeQuiz(problems, ["$05$", "$5.0$", "$6$", "$$"])).toEqual({
    marks: ["right", "right", "wrong", "skipped", "skipped"],
    right: 2,
    wrong: 1,
    skipped: 2,
    score: 40,
  });
});

test("lines up the digits from the end", () => {
  expect(wrongDigits("$93$", "$593$")).toEqual([
    { given: "", expected: "5", isWrong: true },
    { given: "9", expected: "9", isWrong: false },
    { given: "3", expected: "3", isWrong: false },
  ]);
  expect(wrongDigits("$\\frac{1}{2}$", "$3$")).toBeNull();
  expect(wrongDigits("$1.5$", "$15$")).toBeNull();
});
