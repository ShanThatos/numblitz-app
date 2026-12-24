import { isCorrectAnswer } from "~/lib/answers";

interface Parts {
  negative: boolean;
  /** Digits, with a point in a decimal. */
  whole: string;
  top?: string;
  bottom?: string;
}

const read = (answer: string): Parts | null => {
  const match = /^\$(-?)([\d.]*)(?:\\frac\{(\d*)\}\{(\d*)\})?\$$/.exec(answer);
  if (!match) return null;
  const [, sign, whole, top, bottom] = match as (string | undefined)[];
  return { negative: sign === "-", whole: whole ?? "", top, bottom };
};

const valueOf = ({ negative, whole, top, bottom }: Parts) => {
  const fraction =
    top === undefined ? 0 : bottom ? Number(top) / Number(bottom) : NaN;
  return (negative ? -1 : 1) * (Number(whole || 0) + fraction);
};

const sameValue = (a: Parts, b: Parts) =>
  Math.abs(valueOf(a) - valueOf(b)) < 1e-9;

const PLACES = ["ones", "tens", "hundreds", "thousands"];
const COUNT = ["no", "one", "two", "three", "four"];

const compareDigits = (given: string, expected: string): string => {
  if (given.length !== expected.length) {
    const missing = expected.length - given.length;
    const count = COUNT[Math.abs(missing)] ?? "several";
    const digits = Math.abs(missing) === 1 ? "digit" : "digits";
    return `Your answer has ${count} ${digits} too ${missing > 0 ? "few" : "many"}.`;
  }
  const wrong = Array.from(given).flatMap((digit, i) =>
    digit === expected[i] ? [] : [i],
  );
  if (wrong.length === 1 && given.length > 1) {
    const fromEnd = given.length - 1 - wrong[0];
    const isWhole = !given.includes(".");
    const name =
      wrong[0] === 0
        ? "first"
        : isWhole && fromEnd < PLACES.length
          ? PLACES[fromEnd]
          : null;
    return `${name ? `The ${name} digit` : "One digit"} is off. The ${given.length === 2 ? "other digit is" : "other digits are"} right.`;
  }
  const rightAtEnd = given.length - 1 - wrong[wrong.length - 1];
  if (rightAtEnd >= 2) {
    return `The last ${COUNT[rightAtEnd] ?? rightAtEnd.toString()} digits are right.`;
  }
  if (wrong[0] >= 2) {
    return `The first ${COUNT[wrong[0]] ?? wrong[0].toString()} digits are right.`;
  }
  return "";
};

const explainNumber = (given: Parts, expected: Parts) => {
  if (given.whole === expected.whole) {
    return expected.negative
      ? "The digits are right, but the answer is negative."
      : "The digits are right, but the answer is not negative.";
  }
  if (given.whole.replace(".", "") === expected.whole.replace(".", "")) {
    return "The digits are right. Check where the point goes.";
  }
  return compareDigits(given.whole, expected.whole);
};

const explainFraction = (given: Parts, expected: Parts) => {
  if (!given.top || !given.bottom) return "Part of the answer is missing.";
  if (sameValue(given, expected)) {
    const improper = Number(given.top) >= Number(given.bottom);
    return improper && expected.whole
      ? "Same amount. Write it as a mixed number."
      : "Same amount, but not in lowest terms. Tests want lowest terms.";
  }
  const wrong = [
    given.whole !== expected.whole && "whole number",
    given.top !== expected.top && "top",
    given.bottom !== expected.bottom && "bottom",
  ].filter((part) => part !== false);
  if (!wrong.length) return explainNumber(given, expected);
  return wrong.length === 1 ? `Only the ${wrong[0]} is off.` : "";
};

/** One sentence that helps with a wrong answer, or nothing. */
export const explainMistake = (given: string, expected: string): string => {
  const mine = read(given);
  const right = read(expected);
  if (!mine || !right || isCorrectAnswer(given, expected)) return "";
  return right.top === undefined
    ? explainNumber(mine, right)
    : explainFraction(mine, right);
};

/** The wrong digits, by place, for two whole numbers. Null if they don't line up. */
export const wrongDigits = (given: string, expected: string) => {
  const [mine, right] = [read(given), read(expected)];
  if (!mine || !right || mine.top !== undefined || right.top !== undefined) {
    return null;
  }
  if (`${mine.whole}${right.whole}`.includes(".")) return null;
  const a = `${mine.negative ? "−" : ""}${mine.whole}`;
  const b = `${right.negative ? "−" : ""}${right.whole}`;
  const length = Math.max(a.length, b.length);
  if (length > 9) return null;
  const padded = b.padStart(length);
  return Array.from(a.padStart(length)).map((digit, i) => ({
    given: digit.trim(),
    expected: padded[i].trim(),
    isWrong: digit !== padded[i],
  }));
};
