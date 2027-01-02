/** Whether version `a` comes before `b`, such as "1.9" before "1.10.0". */
export const isOlder = (a: string, b: string) => {
  const [first, second] = [a, b].map((x) => x.split(".").map(Number));
  for (let i = 0; i < Math.max(first.length, second.length); i++) {
    const difference = (first[i] ?? 0) - (second[i] ?? 0);
    if (difference) return difference < 0;
  }
  return false;
};
