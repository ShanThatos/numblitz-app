// Turns the shapes of SVG into outlines with only M, L, Q, C and Z, which are all that `pdf.ts` reads.

const write = (command: string, ...numbers: number[]) =>
  command +
  numbers.map((x) => (Math.round(x * 1000) / 1000).toString()).join(" ");

/** How far the control points of a quarter circle are from its ends, for a radius of 1. */
const ROUND = 0.5523;

export const rectPath = (
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) => {
  const [right, bottom] = [x + width, y + height];
  const r = Math.min(radius, width / 2, height / 2);
  const c = r * (1 - ROUND);
  return [
    write("M", x + r, y),
    write("L", right - r, y),
    write("C", right - c, y, right, y + c, right, y + r),
    write("L", right, bottom - r),
    write("C", right, bottom - c, right - c, bottom, right - r, bottom),
    write("L", x + r, bottom),
    write("C", x + c, bottom, x, bottom - c, x, bottom - r),
    write("L", x, y + r),
    write("C", x, y + c, x + c, y, x + r, y),
    "Z",
  ].join("");
};

export const circlePath = (x: number, y: number, radius: number) =>
  rectPath(x - radius, y - radius, 2 * radius, 2 * radius, radius);

/** Part of a circle, as SVG's command A describes it, in curves of at most a quarter circle. */
const arc = (
  [x1, y1]: [number, number],
  [x2, y2]: [number, number],
  radius: number,
  isLong: boolean,
  isClockwise: boolean,
) => {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const half = Math.hypot(dx, dy) / 2;
  if (!half) return "";
  const r = Math.max(radius, half);
  const away =
    (Math.sqrt(r * r - half * half) / (2 * half)) *
    (isLong === isClockwise ? 1 : -1);
  const [cx, cy] = [(x1 + x2) / 2 + dy * away, (y1 + y2) / 2 - dx * away];
  const start = Math.atan2(y1 - cy, x1 - cx);
  let turn = Math.atan2(y2 - cy, x2 - cx) - start;
  if (isClockwise && turn < 0) turn += 2 * Math.PI;
  if (!isClockwise && turn > 0) turn -= 2 * Math.PI;
  const count = Math.ceil(Math.abs(turn) / (Math.PI / 2) - 1e-6);
  const step = turn / count;
  const bend = (4 / 3) * Math.tan(step / 4) * r;
  return Array.from({ length: count }, (_, i) => {
    const [a, b] = [start + i * step, start + (i + 1) * step];
    return write(
      "C",
      cx + r * Math.cos(a) - bend * Math.sin(a),
      cy + r * Math.sin(a) + bend * Math.cos(a),
      cx + r * Math.cos(b) + bend * Math.sin(b),
      cy + r * Math.sin(b) - bend * Math.cos(b),
      cx + r * Math.cos(b),
      cy + r * Math.sin(b),
    );
  }).join("");
};

/** How many numbers each command takes. */
const TAKES: Partial<Record<string, number>> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  Q: 4,
  C: 6,
  A: 7,
};

/** For any SVG path whose arcs are parts of circles. */
export const toCurves = (path: string) => {
  let [x, y] = [0, 0];
  let start = [0, 0];
  const result: string[] = [];
  for (const [, letter, text] of path.matchAll(/([a-z])([^a-z]*)/gi)) {
    const command = letter.toUpperCase();
    if (command === "Z") {
      result.push("Z");
      [x, y] = start;
      continue;
    }
    const takes = TAKES[command];
    if (!takes) throw new Error(`can't read the path ${path}`);
    const isRelative = letter !== command;
    const numbers = (text.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    for (let i = 0; i < numbers.length; i += takes) {
      const own = numbers.slice(i, i + takes);
      const from: [number, number] = [x, y];
      const points = own.map((value, j) => {
        if (!isRelative || (command === "A" && j < 5)) return value;
        const isX = command === "A" ? j === 5 : j % 2 === 0;
        return value + (command === "V" || !isX ? y : x);
      });
      if (command === "H") x = points[0];
      else if (command === "V") y = points[0];
      else [x, y] = points.slice(-2);
      if (command === "A") {
        const [radius, , , isLong, isClockwise] = own;
        result.push(arc(from, [x, y], radius, !!isLong, !!isClockwise));
      } else if (command === "H" || command === "V") {
        result.push(write("L", x, y));
      } else {
        // After the first point, M goes on with lines.
        result.push(write(command === "M" && i ? "L" : command, ...points));
      }
      if (command === "M" && !i) start = [x, y];
    }
  }
  return result.join("");
};
