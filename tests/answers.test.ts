import { isCorrectAnswer } from "~/lib/answers";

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
])("%s is right when the answer is %s", (given, expected) => {
  expect(isCorrectAnswer(given, expected)).toBe(true);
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
])("%s is wrong when the answer is %s", (given, expected) => {
  expect(isCorrectAnswer(given, expected)).toBe(false);
});
