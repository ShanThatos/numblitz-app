/** An SVG, and steps that change attributes of its elements by their `id`. */
export interface MovingPicture {
  svg: string;
  steps: MovingStep[];
}

export interface MovingStep {
  say: string;
  set?: Changes;
}

export type Changes = Record<string, Record<string, string> | undefined>;

export const changesUntil = (steps: MovingStep[], step: number): Changes => {
  const all: Changes = {};
  for (const { set = {} } of steps.slice(0, step + 1))
    for (const [id, attributes] of Object.entries(set))
      all[id] = { ...all[id], ...attributes };
  return all;
};

const HEX = /^#[\da-f]{6}$/i;
const NUMBER = /-?\d+(\.\d+)?/g;

const channels = (color: string) =>
  [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));

export const between = (from: string, to: string, t: number) => {
  if (from === to || t >= 1) return to;
  if (HEX.test(from) && HEX.test(to)) {
    const goals = channels(to);
    return `#${channels(from)
      .map((start, i) =>
        Math.round(start + (goals[i] - start) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`;
  }
  const goals = to.match(NUMBER) ?? [];
  let i = 0;
  return from.replace(NUMBER, (number) => {
    const start = Number(number);
    const goal = Number(goals[i++] ?? start);
    return (Math.round((start + (goal - start) * t) * 100) / 100).toString();
  });
};

const SHORTEST_MS = 1900;
const MS_PER_LETTER = 40;

/** Long enough to read the sentence and watch. */
export const lengthOf = ({ say }: MovingStep) =>
  Math.max(
    SHORTEST_MS,
    1000 + say.replace(/[$*\\{}]|times/g, "").length * MS_PER_LETTER,
  );
