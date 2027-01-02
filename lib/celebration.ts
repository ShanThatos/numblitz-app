export const progress = (elapsed: number, from: number, length: number) =>
  Math.min(1, Math.max(0, (elapsed - from) / length));
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const spring = (t: number) =>
  t <= 0
    ? 0
    : t >= 1
      ? 1
      : 1 - Math.exp(-6 * t) * Math.cos(t * Math.PI * 3) * (1 - t);

export interface Burst {
  x: number;
  y: number;
  /** In degrees: 0 is to the right, 90 is up. */
  angle: number;
  spread: number;
  power: number;
  count: number;
  delay: number;
}

const GRAVITY = 900;
const DRAG = 2.1;
const SECONDS = 2.9;
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

const random = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const pieceAt = (burst: Burst, seed: number, elapsed: number) => {
  const chance = (n: number) => random(seed + n);
  const t = (elapsed - burst.delay) / 1000 - chance(1) * 0.08;
  if (t <= 0 || t >= SECONDS) return "";
  const angle =
    ((burst.angle + (chance(2) - 0.5) * burst.spread) * Math.PI) / 180;
  const speed = burst.power * (0.35 + 0.75 * chance(3));
  const gone = (1 - Math.exp(-DRAG * t)) / DRAG;
  const fall = (GRAVITY / DRAG) * (t - gone) * (0.55 + 0.5 * chance(4));
  const sway = Math.sin(t * (3 + 3 * chance(5)) + chance(6) * 6);
  const x =
    burst.x + Math.cos(angle) * speed * gone + sway * 9 * Math.min(1, t);
  const y = burst.y - Math.sin(angle) * speed * gone + fall;

  const size = (3.5 + 3 * chance(7)) * Math.min(1, (SECONDS - t) / 0.6);
  const turn = (chance(8) - 0.5) * 16 * t + chance(9) * 6;
  const flip = 0.62 * Math.cos(t * (5 + 6 * chance(10)) + chance(11) * 6);
  const [cos, sin] = [Math.cos(turn) * size, Math.sin(turn) * size];
  const corners = CORNERS.map(([a, b]) => {
    const [dx, dy] = [a * cos - b * flip * sin, a * sin + b * flip * cos];
    return `${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
  });
  return `M${corners.join("L")}Z`;
};

/** One path for each color, because moving a few is fast on any phone. */
export const confettiPaths = (
  bursts: Burst[],
  colors: number,
  elapsed: number,
) => {
  const paths = Array.from({ length: colors }, () => "");
  bursts.forEach((burst, b) => {
    for (let i = 0; i < burst.count; i++)
      paths[i % colors] += pieceAt(burst, b * 997 + i * 13, elapsed);
  });
  return paths;
};

export const confettiLength = (bursts: Burst[]) =>
  Math.max(...bursts.map(({ delay }) => delay)) + SECONDS * 1000 + 80;

/** Two bursts that cross, from the left and right edge. */
export const fromBothSides = (
  width: number,
  y: number,
  burst: Pick<Burst, "power" | "count" | "delay">,
): Burst[] => [
  { x: -10, y, angle: 66, spread: 38, ...burst },
  { x: width + 10, y, angle: 114, spread: 38, ...burst },
];
