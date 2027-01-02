const readWhole = (answer: string) =>
  /^\$(-?\d*)\$$/.exec(answer)?.[1].replace("-", "−");

export const wrongDigits = (given: string, expected: string) => {
  const [mine, right] = [readWhole(given), readWhole(expected)];
  if (mine === undefined || right === undefined) return null;
  const length = Math.max(mine.length, right.length);
  if (length > 9) return null;
  const padded = right.padStart(length);
  return Array.from(mine.padStart(length)).map((digit, i) => ({
    given: digit.trim(),
    expected: padded[i].trim(),
    isWrong: digit !== padded[i],
  }));
};
