import { MathProblem } from "~/api/types";

const NUMBER = /^(0|[1-9]\d*)$/;
const DECIMAL = /^([1-9]\d*)?\.\d*[1-9]$/;
const FRACTION = /^([1-9]\d*)?\\frac\{([1-9]\d*)\}\{([1-9]\d*)\}$/;

const commonDivisor = (a: bigint, b: bigint): bigint =>
  b ? commonDivisor(b, a % b) : a;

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

/** Must match estimate.ts in numblitz-server. */
export const estimateRange = (exact: number) => [
  Math.ceil(exact * 0.95 - 1e-9),
  Math.floor(exact * 1.05 + 1e-9),
];

export const rangeText = (exact: number) => {
  const [low, high] = estimateRange(exact);
  return `Right: ${low.toString()} to ${high.toString()}`;
};

const isGoodEstimate = (given: string, exact: number) => {
  const [low, high] = estimateRange(exact);
  const digits = /^\$(.+)\$$/.exec(given)?.[1] ?? "";
  return NUMBER.test(digits) && Number(digits) >= low && Number(digits) <= high;
};

/** Must match grade.ts in numblitz-server. */
export const isCorrectAnswer = (
  given: string,
  problem: Pick<MathProblem, "answer" | "any_form" | "exact">,
) => {
  const { answer, exact } = problem;
  if (exact !== undefined) return isGoodEstimate(given, exact);
  if (given === answer) return true;
  // Scores saved before these rules keep the marks they had: extra zeros were fine.
  if (problem.any_form === undefined)
    return dropAllZeros(given) === dropAllZeros(answer);
  if (!problem.any_form) return false;
  const [mine, right] = [readNumber(given), readNumber(answer)];
  return !!mine && !!right && mine[0] * right[1] === right[0] * mine[1];
};
