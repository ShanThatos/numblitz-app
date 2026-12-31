type Point = [x: number, y: number];
/** An edge of something shaded. With angles, a circle becomes a piece of pie. */
type Loop =
  Point[] | { center: Point; radius: number; from?: number; to?: number };

type Item =
  | {
      type: "line";
      points: Point[];
      look?: "thin" | "thick" | "dashed";
      arrows?: "end" | "both";
    }
  | { type: "outline"; points: Point[] }
  | { type: "shaded"; loops: Loop[] }
  | { type: "circle"; center: Point; radius: number }
  | { type: "arc"; center: Point; radius: number; from: number; to: number }
  | { type: "dot"; at: Point; open?: true }
  | { type: "corner"; points: Point[] }
  | { type: "angle"; points: Point[]; text: string; radius?: number }
  | { type: "marks"; points: Point[]; count: number }
  | { type: "side"; points: Point[]; text: string }
  | { type: "name"; at: Point; text: string; toward?: number }
  | { type: "text"; at: Point; text: string };

/** Only the tutor uses colors. A question must make sense in black and white. */
export type FigureColor = "red" | "blue" | "green" | "gold" | "gray";

/**
 * The drawing of a question, as the server describes it. `figure.ts` in numblitz-server explains the
 * parts.
 */
export interface Figure {
  /** What can be seen, in words. */
  about: string;
  items: (Item & { color?: FigureColor })[];
  /** How wide and high it can be, as a multiple of the size of its text. */
  size?: Point;
}

/**
 * Which drawings this app can show. The server only sends questions with a drawing to those that say
 * so. Raise it together with `FIGURES` on the server when there is a new kind of item.
 */
export const FIGURES = 1;
