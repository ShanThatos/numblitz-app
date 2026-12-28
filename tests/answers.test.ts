import { isCorrectAnswer } from "~/lib/answers";

// The contest function in numblitz-server has the same cases.
test.each([
  ["$.5$", "$.5$", true],
  ["$0.5$", "$.5$", false],
  ["$.50$", "$.5$", false],
  ["$8.00$", "$8.00$", true],
  ["$8$", "$8.00$", false],
  ["$8.0$", "$8.00$", false],
  ["$\\frac{1}{2}$", "$.5$", false],
  ["$\\frac{5}{2}$", "$2\\frac{1}{2}$", false],
  ["B", "B", true],
  ["$-7$", "$7$", false],
])("%s for %s, in the form that is asked for: %s", (given, answer, right) => {
  expect(isCorrectAnswer(given, { answer, any_form: false })).toBe(right);
});

const FORMS = ["$2.5$", "$\\frac{5}{2}$", "$2\\frac{1}{2}$"];
test.each(FORMS)(
  "any form is right for %s when none is asked for",
  (answer) => {
    for (const given of FORMS)
      expect(isCorrectAnswer(given, { answer, any_form: true })).toBe(true);
    for (const given of [
      "$02.5$",
      "$2.50$",
      "$\\frac{10}{4}$",
      "$2\\frac{2}{4}$",
      "$1\\frac{3}{2}$",
      "$-2.5$",
      "$2$",
      "$2.$",
      "$2\\frac{1}{}$",
      "$2\\frac{1}{0}$",
      "$$",
    ])
      expect(isCorrectAnswer(given, { answer, any_form: true })).toBe(false);
  },
);

test.each([
  ["$-.25$", "$-\\frac{1}{4}$", true],
  ["$-0.25$", "$-\\frac{1}{4}$", false],
  ["$-6\\frac{1}{4}$", "$-\\frac{25}{4}$", true],
  ["$.03125$", "$\\frac{1}{32}$", true],
  ["$.66666666666667$", "$\\frac{2}{3}$", false],
  ["$-3$", "$-3$", true],
  ["$-3.0$", "$-3$", false],
  ["$\\frac{3}{1}$", "$3$", false],
  ["$\\frac{6}{2}$", "$3$", false],
])("%s for %s, in any form: %s", (given, answer, right) => {
  expect(isCorrectAnswer(given, { answer, any_form: true })).toBe(right);
});

test.each([
  ["$42$", "$42$"],
  ["$0.5$", "$.5$"],
  ["$.5$", "$0.5$"],
  ["$.50$", "$.5$"],
  ["$-0.5$", "$-.5$"],
  ["$12.5$", "$12.50$"],
  ["$12$", "$12.00$"],
  ["$7.$", "$7$"],
  ["$007$", "$7$"],
  ["$-0$", "$0$"],
  ["$00$", "$0$"],
  ["$\\frac{03}{4}$", "$\\frac{3}{4}$"],
  ["$02\\frac{1}{2}$", "$2\\frac{1}{2}$"],
  ["B", "B"],
])("an old score keeps %s right for %s", (given, expected) => {
  expect(isCorrectAnswer(given, { answer: expected })).toBe(true);
});

test.each([
  ["$5$", "$.5$"],
  ["$.05$", "$.5$"],
  ["$70$", "$7$"],
  ["$-7$", "$7$"],
  ["$.333$", "$.3333$"],
  ["$\\frac{2}{4}$", "$\\frac{1}{2}$"],
  ["$\\frac{5}{2}$", "$2\\frac{1}{2}$"],
  ["$2\\frac{2}{4}$", "$2\\frac{1}{2}$"],
  ["$-\\frac{1}{2}$", "$\\frac{1}{2}$"],
  ["$\\frac{1}{}$", "$\\frac{1}{2}$"],
  ["$$", "$0$"],
  ["$-$", "$0$"],
  ["$.$", "$0$"],
  ["", "A"],
  ["A", "B"],
])("an old score keeps %s wrong for %s", (given, expected) => {
  expect(isCorrectAnswer(given, { answer: expected })).toBe(false);
});

test.each([
  ["$24000$", true],
  // 5% below and above 23,994.
  ["$22795$", true],
  ["$25193$", true],
  ["$22794$", false],
  ["$25194$", false],
  ["$24000.5$", false],
  ["", false],
])("%s as an estimate of 387 × 62", (given, right) => {
  const problem = { answer: "$23994$", any_form: false, exact: 23994 };
  expect(isCorrectAnswer(given, problem)).toBe(right);
});
