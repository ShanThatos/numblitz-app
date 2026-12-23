/** "007" and "7.0" become "7", ".50" becomes "0.5". Null if there is no digit. */
const normalizeNumber = (text: string) => {
  if (!/\d/.test(text)) return null;
  const [whole, decimals = ""] = text.split(".");
  const wholeDigits = whole.replace(/^0+/, "") || "0";
  const decimalDigits = decimals.replace(/0+$/, "");
  return decimalDigits ? `${wholeDigits}.${decimalDigits}` : wholeDigits;
};

const normalizeAnswer = (answer: string) => {
  const match = /^\$(-?)(\d*\.?\d*)(?:\\frac\{(\d+)\}\{(\d+)\})?\$$/.exec(
    answer,
  );
  if (!match) return answer;
  const [, sign, wholeText, numerator, denominator] = match as (
    string | undefined
  )[];

  const whole = wholeText ? normalizeNumber(wholeText) : "";
  if (whole === null) return answer;
  if (numerator === undefined || denominator === undefined) {
    if (!whole) return answer;
    return whole === "0" ? whole : `${sign ?? ""}${whole}`;
  }
  return `${sign ?? ""}${whole} ${normalizeNumber(numerator) ?? ""}/${normalizeNumber(denominator) ?? ""}`;
};

/**
 * Whether an answer counts as right. Zeros that change nothing are ignored, so
 * 0.5, .5 and .50 are the same. The form still matters: number sense answers
 * must be in lowest terms, so 2/4 is not 1/2, and 5/2 is not 2 1/2.
 */
export const isCorrectAnswer = (given: string, expected: string) =>
  normalizeAnswer(given) === normalizeAnswer(expected);
