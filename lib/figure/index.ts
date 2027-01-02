type Point = [x: number, y: number];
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

export type FigureColor = "red" | "blue" | "green" | "gold" | "gray";

export interface Figure {
  about: string;
  items: (Item & { color?: FigureColor })[];
  size?: Point;
}

/**
 * Raise it together with `FIGURES` on the server when there is a new kind of
 * item.
 */
export const FIGURES = 1;
