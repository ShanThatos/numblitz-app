import { explainMistake, wrongDigits } from "~/lib/quiz/feedback";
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

test.each([
  ["$583$", "$593$", "The tens digit is off. The other digits are right."],
  ["$493$", "$593$", "The first digit is off. The other digits are right."],
  ["$59$", "$593$", "Your answer has one digit too few."],
  ["$59300$", "$593$", "Your answer has two digits too many."],
  ["$1156$", "$2256$", "The last two digits are right."],
  ["$5.93$", "$59.3$", "The digits are right. Check where the point goes."],
  ["$12$", "$-12$", "The digits are right, but the answer is negative."],
  ["$\\frac{3}{4}$", "$\\frac{3}{5}$", "Only the bottom is off."],
  ["$\\frac{3}{}$", "$\\frac{3}{5}$", "Part of the answer is missing."],
  ["$5$", "$5$", ""],
  ["B", "C", ""],
])("explains %s for %s", (given, expected, hint) => {
  expect(explainMistake(given, expected)).toBe(hint);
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
