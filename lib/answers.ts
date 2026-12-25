import { MathProblem } from "~/api/types";

const NUMBER = /^(0|[1-9]\d*)$/;
const DECIMAL = /^([1-9]\d*)?\.\d*[1-9]$/;
const FRACTION = /^([1-9]\d*)?\\frac\{([1-9]\d*)\}\{([1-9]\d*)\}$/;

const commonDivisor = (a: bigint, b: bigint): bigint =>
  b ? commonDivisor(b, a % b) : a;

/**
 * The top and bottom of a number that is written as contests ask: fractions in
 * lowest terms, and no zero that could be left out. Null for any other text,
 * such as 0.5, .50, 2/4 or 1 3/2.
 */
const readNumber = (text: string): [bigint, bigint] | null => {
  const [, minus, digits] = /^\$(-?)(.+)\$$/.exec(text) ?? [];
  if (!digits) return null;
  const sign = BigInt(minus ? -1 : 1);
  if (NUMBER.test(digits)) return [sign * BigInt(digits), BigInt(1)];
  if (DECIMAL.test(digits)) {
    const places = digits.length - 1 - digits.indexOf(".");
    return [
      sign * BigInt(digits.replace(".", "")),
      BigInt("1" + "0".repeat(places)),
    ];
  }
  const fraction = FRACTION.exec(digits) as (string | undefined)[] | null;
  if (!fraction) return null;
  const [whole, top, bottom] = fraction.slice(1).map((x) => BigInt(x ?? 0));
  const isReduced =
    bottom > BigInt(1) && commonDivisor(top, bottom) === BigInt(1);
  if (!isReduced || (whole && top > bottom)) return null;
  return [sign * (whole * bottom + top), bottom];
};

/** "007" and "7.0" become "7", ".50" becomes "0.5". Null if there is no digit. */
const dropZeros = (text: string) => {
  if (!/\d/.test(text)) return null;
  const [whole, decimals = ""] = text.split(".");
  const wholeDigits = whole.replace(/^0+/, "") || "0";
  const decimalDigits = decimals.replace(/0+$/, "");
  return decimalDigits ? `${wholeDigits}.${decimalDigits}` : wholeDigits;
};

const dropAllZeros = (answer: string) => {
  const match = /^\$(-?)(\d*\.?\d*)(?:\\frac\{(\d+)\}\{(\d+)\})?\$$/.exec(
    answer,
  );
  if (!match) return answer;
  const [, sign, wholeText, top, bottom] = match as (string | undefined)[];

  const whole = wholeText ? dropZeros(wholeText) : "";
  if (whole === null) return answer;
  if (top === undefined || bottom === undefined) {
    if (!whole) return answer;
    return whole === "0" ? whole : `${sign ?? ""}${whole}`;
  }
  return `${sign ?? ""}${whole} ${dropZeros(top) ?? ""}/${dropZeros(bottom) ?? ""}`;
};

/**
 * Whether an answer counts as right, by the rules of number sense contests:
 * .5 but not 0.5 or .50, 1/2 but not 2/4, and 8.00 for money. A question that
 * doesn't say how to write the answer takes 2.5, 5/2 and 2 1/2 alike.
 *
 * The contest function in numblitz-server has the same rules (grade.ts).
 */
export const isCorrectAnswer = (
  given: string,
  problem: Pick<MathProblem, "answer" | "any_form">,
) => {
  const { answer } = problem;
  if (given === answer) return true;
  // Scores saved before these rules keep the marks they had: extra zeros were fine.
  if (problem.any_form === undefined)
    return dropAllZeros(given) === dropAllZeros(answer);
  if (!problem.any_form) return false;
  const [mine, right] = [readNumber(given), readNumber(answer)];
  return !!mine && !!right && mine[0] * right[1] === right[0] * mine[1];
};

/** The right answer in the form that was tried, such as 2.5 for 2.50, if it has that form. */
export const answerLike = (given: string, problem: MathProblem) => {
  const value = problem.any_form && readNumber(problem.answer);
  if (!value || !/\d/.test(given)) return problem.answer;
  const [signed, bottom] = value;
  const [top, sign] = signed < BigInt(0) ? [-signed, "-"] : [signed, ""];
  const divisor = commonDivisor(top, bottom);
  const [over, under] = [top / divisor, bottom / divisor];
  const [whole, rest] = [over / under, over % under];
  if (!rest) return `$${sign}${whole.toString()}$`;

  const fraction = (x: bigint) =>
    `\\frac{${x.toString()}}{${under.toString()}}`;
  if (/^\$-?\\frac/.test(given) || (given.includes("\\frac") && !whole))
    return `$${sign}${fraction(over)}$`;
  if (given.includes("\\frac"))
    return `$${sign}${whole.toString()}${fraction(rest)}$`;

  let decimals = "";
  let left = rest;
  while (left && decimals.length < 8) {
    decimals += ((left * BigInt(10)) / under).toString();
    left = (left * BigInt(10)) % under;
  }
  if (left) return problem.answer;
  return `$${sign}${whole ? whole.toString() : ""}.${decimals}$`;
};
