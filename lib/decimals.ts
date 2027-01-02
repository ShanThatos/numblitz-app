const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

export const decimalOf = (top: number, bottom: number) => {
  let digits = "";
  let rest = top % bottom;
  const seen = new Map<number, number>();
  while (rest && !seen.has(rest)) {
    seen.set(rest, digits.length);
    digits += Math.floor((rest * 10) / bottom).toString();
    rest = (rest * 10) % bottom;
  }
  if (!rest) return `.${digits}`;
  const repeatsFrom = seen.get(rest) ?? 0;
  return `{.${digits.slice(0, repeatsFrom)}~${digits.slice(repeatsFrom)}}`;
};

export const percentOf = (top: number, bottom: number) => {
  const whole = Math.floor((top * 100) / bottom).toString();
  const rest = (top * 100) % bottom;
  if (!rest) return `${whole}%`;
  const divisor = gcd(rest, bottom);
  return `${whole}{${(rest / divisor).toString()}/${(bottom / divisor).toString()}}%`;
};

const family = (...bottoms: number[]): [number, number][] =>
  bottoms.flatMap((bottom) =>
    Array.from({ length: bottom - 1 }, (_, i): [number, number] => [
      i + 1,
      bottom,
    ]).filter(([top]) => gcd(top, bottom) === 1),
  );

export const DECIMAL_FAMILIES = [
  { name: "Halves and fourths", fractions: family(2, 4) },
  { name: "Fifths", fractions: family(5) },
  { name: "Eighths", fractions: family(8) },
  { name: "Thirds and sixths", fractions: family(3, 6) },
  { name: "Sevenths", fractions: family(7) },
  { name: "Ninths", fractions: family(9), folded: true },
  { name: "Tenths", fractions: family(10), folded: true },
  { name: "Elevenths", fractions: family(11), folded: true },
  { name: "Twelfths", fractions: family(12), folded: true },
];
