export interface MovingPart {
  at: [x: number, y: number, width: number, height: number];
  look?: "plain" | "pale" | "coral" | "deep";
  text?: string;
  size?: number;
  hidden?: boolean;
}

export interface MovingPicture {
  about: string;
  size: [width: number, height: number];
  parts: Record<string, MovingPart>;
  steps: {
    say: string;
    set?: Record<string, Partial<MovingPart>>;
    hold?: number;
  }[];
}

export const partsAt = ({ parts, steps }: MovingPicture, step: number) =>
  Object.entries(parts).map(([id, part]): [string, MovingPart] => [
    id,
    steps
      .slice(0, step + 1)
      .reduce<MovingPart>((now, { set }) => ({ ...now, ...set?.[id] }), part),
  ]);

const SHORTEST_MS = 1700;
const MS_PER_LETTER = 38;

export const holdOf = ({ say, hold }: MovingPicture["steps"][number]) =>
  hold ?? Math.max(SHORTEST_MS, 900 + say.length * MS_PER_LETTER);
