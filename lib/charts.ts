// What the tables to learn say, on the screen (components/screens/trick/charts.tsx) and on paper.

type Cards = [top: string, bottom: string][];

const countTo = (n: number, from = 1) =>
  Array.from({ length: n - from + 1 }, (_, i) => from + i);

const powers = (of: [base: number, exponent: number][]): Cards =>
  of.map(([base, exponent]) => [
    `${base.toString()}^${exponent.toString()}`,
    (base ** exponent).toString(),
  ]);

export const SQUARES = powers(countTo(36).map((n) => [n, 2]));
export const CUBES = powers([...countTo(16), 20, 25].map((n) => [n, 3]));
export const POWERS_OF_2 = powers(countTo(12, 4).map((n) => [2, n]));

const isPrime = (n: number) =>
  n > 1 && countTo(n - 1, 2).every((divisor) => n % divisor !== 0);

/** Ten by ten, up to 100. */
export const PRIMES = countTo(9, 0).map((ten) => ({
  ten: `${(ten * 10).toString()}s`,
  primes: countTo(ten * 10 + 9, ten * 10)
    .filter(isPrime)
    .map(String),
}));

export const ROMAN: Cards = [
  ["1", "I"],
  ["5", "V"],
  ["10", "X"],
  ["50", "L"],
  ["100", "C"],
  ["500", "D"],
  ["1000", "M"],
];
export const FOURS_AND_NINES: Cards = [
  ["4", "IV"],
  ["9", "IX"],
  ["40", "XL"],
  ["90", "XC"],
  ["400", "CD"],
  ["900", "CM"],
];

export const DIVISIBILITY: [
  divisor: number,
  rule: string,
  remainder: boolean,
][] = [
  [2, "The last digit is even", false],
  [3, "Add the digits, divide by 3", true],
  [4, "Divide the last two digits by 4", true],
  [5, "Divide the last digit by 5", true],
  [6, "2 and 3 both divide it", false],
  [
    7,
    "Double the last digit, take it from the rest. See if 7 divides that.",
    false,
  ],
  [8, "Divide the last three digits by 8", true],
  [9, "Add the digits, divide by 9", true],
  [10, "The last digit is 0", true],
  [11, "From the right: add, subtract, add, … Divide by 11", true],
  [12, "3 and 4 both divide it", false],
];

export const COUNTING = [
  ["Base 10", "Base 6", "Base 2"],
  ...countTo(8, 0).map((n) => [n.toString(), n.toString(6), n.toString(2)]),
];
