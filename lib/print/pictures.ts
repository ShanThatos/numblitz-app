import { Children, Fragment, isValidElement, ReactNode } from "react";
import { Label, Picture } from "~/components/screens/trick/drawing";
import {
  Caption,
  Columns,
  NeighborSums,
  PICTURES,
  PLACES,
  PLACES_CAPTION,
  PlaceValues,
} from "~/components/screens/trick/pictures";
import { fromNotation } from "~/lib/math";
import { Circle, Path, Polygon, Rect } from "react-native-svg";
import { circlePath, rectPath, toCurves } from "./outlines";
import { Paint, Pdf } from "./pdf";
import { draw, SANS, typeset } from "./typeset";

// The pictures of the explanations, on paper. They are drawn from the same elements as on the screen,
// in grays, so a new picture made of SVG shapes needs nothing here. Only the few that are made of boxes
// on the screen are drawn again below.

export interface PaperPicture {
  width: number;
  height: number;
  /** In our short notation. */
  caption?: string;
  draw: (pdf: Pdf, x: number, y: number, scale: number) => void;
}

/** A piece of a drawing, in the units of its picture. */
type Piece = (pdf: Pdf, x: number, y: number, scale: number) => void;

const OUTLINE = 0.45;
/** On the screen they stand on coral. White and pale shapes get an outline here. */
const GRAYS: Partial<Record<string, number>> = {
  "#121014": 0,
  "#54261c": 0.3,
  "#9c503e": 0.5,
  "#d8735a": 0.68,
  "#fbddd6": 0.88,
  "#fff": 1,
  currentcolor: 1,
};

const grayOf = (color: string) => {
  const gray = GRAYS[color.toLowerCase()];
  if (gray === undefined) throw new Error(`no gray for ${color}`);
  return gray;
};

interface ShapeProps {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
}

const paintOf = (
  { fill = "#121014", stroke, strokeWidth = 1, strokeDasharray }: ShapeProps,
  isOnGray = false,
): Paint => {
  const paint: Paint = {
    ...(fill !== "none" && { fill: grayOf(fill) }),
    ...(stroke && {
      // A white line can't be seen on paper, except on a gray circle.
      stroke: Math.min(isOnGray ? 1 : 0.62, grayOf(stroke)),
      width: strokeWidth,
    }),
    ...(strokeDasharray && { dash: strokeDasharray.split(" ").map(Number) }),
  };
  return paint.fill !== undefined &&
    paint.fill > 0.85 &&
    paint.stroke === undefined
    ? { ...paint, stroke: OUTLINE, width: 1.2 }
    : paint;
};

const shape =
  (path: string, props: ShapeProps, isOnGray = false): Piece =>
  (pdf, x, y, scale) => {
    pdf.path(path, { x, y, scale }, paintOf(props, isOnGray));
  };

const ALIGN = { start: "left", middle: "center", end: "right" } as const;

/** Its middle is at `at`, or the end that `anchor` names, and its baseline at `baseline`. */
const text =
  (
    words: string,
    at: number,
    baseline: number,
    size: number,
    gray = 0,
    anchor: keyof typeof ALIGN = "middle",
  ): Piece =>
  (pdf, x, y, scale) => {
    const block = typeset(words, {
      size: size * scale,
      width: 999,
      weight: 700,
      font: SANS,
    });
    draw(
      pdf,
      block,
      x + at * scale,
      y + baseline * scale - block.baseline,
      ALIGN[anchor],
      gray,
    );
  };

type Props<T extends (props: never) => unknown> = Parameters<T>[0];

const readPieces = (node: ReactNode, isOnGray = false): Piece[] =>
  Children.toArray(node).flatMap((child): Piece[] => {
    if (!isValidElement(child)) return [];
    const { type, props } = child;
    if (type === Fragment)
      return readPieces((props as { children?: ReactNode }).children, isOnGray);
    if (type === Label) {
      const label = props as Props<typeof Label>;
      const { x, y, size = 16, color = "#121014", anchor, children } = label;
      return [text(String(children), x, y, size, grayOf(color), anchor)];
    }
    const numbers = props as Record<string, number>;
    if (type === Rect) {
      const { x, y, width, height, rx = 0 } = numbers;
      return [shape(rectPath(x, y, width, height, rx), props as ShapeProps)];
    }
    if (type === Circle)
      return [
        shape(
          circlePath(numbers.cx, numbers.cy, numbers.r),
          props as ShapeProps,
        ),
      ];
    if (type === Path)
      return [
        shape(
          toCurves((props as { d: string }).d),
          props as ShapeProps,
          isOnGray,
        ),
      ];
    if (type === Polygon) {
      const { points } = props as { points: string };
      const corners = points.split(" ").map((point) => point.replace(",", " "));
      return [shape(`M${corners.join("L")}Z`, props as ShapeProps)];
    }
    if (typeof type === "function")
      return readPieces(
        (type as (props: unknown) => ReactNode)(props),
        isOnGray,
      );
    throw new Error("a picture has a part that paper doesn't know");
  });

/** Whether its lines run across a filled circle. */
const hasGrayCircle = (node: ReactNode): boolean =>
  Children.toArray(node).some((child) => {
    if (!isValidElement(child)) return false;
    const { type, props } = child;
    if (type === Circle) {
      const { fill, r } = props as { fill?: string; r: number };
      return r > 20 && !!fill && fill !== "none" && grayOf(fill) === 0.68;
    }
    return (
      typeof type === "function" &&
      type !== Label &&
      !(type.prototype as { isReactComponent?: unknown } | undefined)
        ?.isReactComponent &&
      hasGrayCircle((type as (props: unknown) => ReactNode)(props))
    );
  });

const box = (
  x: number,
  y: number,
  width: number,
  height: number,
  words: string,
  isDark = false,
  size = height * 0.5,
): Piece[] => [
  shape(rectPath(x, y, width, height, Math.min(width, height) * 0.2), {
    fill: isDark ? "#54261C" : "#fff",
  }),
  text(
    fromNotation(words),
    x + width / 2,
    y + height / 2 + size * 0.34,
    size,
    isDark ? 1 : 0,
  ),
];

const all =
  (pieces: Piece[]): Piece =>
  (...at) => {
    pieces.forEach((piece) => {
      piece(...at);
    });
  };

const neighborSums = (): PaperPicture => {
  const line = (from: number, to: number) =>
    shape(
      `M${(59 + from * 64).toString()} 58L${(27 + to * 64).toString()} 80`,
      { fill: "none", stroke: "#121014", strokeWidth: 2 },
    );
  return {
    width: 246,
    height: 158,
    draw: all([
      ...["4", "3", "2"].flatMap((digit, i) =>
        box(32 + i * 64, 0, 54, 54, digit),
      ),
      ...[0, 1, 2].flatMap((from) => [line(from, from), line(from, from + 1)]),
      ...[
        ["4", "4"],
        ["7", "4 + 3"],
        ["5", "3 + 2"],
        ["2", "2"],
      ].flatMap(([digit, sum], i) => [
        ...box(i * 64, 84, 54, 54, digit, true),
        text(fromNotation(sum), 27 + i * 64, 154, 14),
      ]),
    ]),
  };
};

const columns = ({
  carries,
  rows,
  answer,
}: Props<typeof Columns>): PaperPicture => {
  const step = 50;
  const width = step * carries.length - 6;
  const middle = (i: number) => i * step + 22;
  const lineY = 36 + rows.length * 42;
  return {
    width,
    height: lineY + 60,
    draw: all([
      ...carries.flatMap((carry, i) =>
        carry
          ? box(i * step, 0, 44, 28, carry, false, carry.length > 1 ? 15 : 18)
          : [],
      ),
      ...rows.flatMap((row, j) =>
        row.flatMap((digit, i) =>
          digit ? [text(fromNotation(digit), middle(i), 66 + j * 42, 34)] : [],
        ),
      ),
      shape(`M0 ${lineY.toString()}L${width.toString()} ${lineY.toString()}`, {
        fill: "none",
        stroke: "#121014",
        strokeWidth: 2.5,
      }),
      ...answer.flatMap((digit, i) =>
        digit ? box(i * step, lineY + 8, 44, 50, digit, true) : [],
      ),
    ]),
  };
};

const placeValues = (): PaperPicture => ({
  width: 240,
  height: 156,
  caption: PLACES_CAPTION,
  draw: all(
    PLACES.flatMap(([place, digit, value], i) => [
      text(fromNotation(place), 36 + i * 84, 14, 16),
      ...box(i * 84, 24, 72, 72, digit),
      ...box(i * 84, 102, 72, 50, value, true),
    ]),
  ),
});

/** React Native's own views are classes in tests. Only what is in them matters. */
const contentsOf = (type: unknown, props: unknown) =>
  typeof type === "function" &&
  !(type.prototype as { isReactComponent?: unknown } | undefined)
    ?.isReactComponent
    ? (type as (props: unknown) => ReactNode)(props)
    : (props as { children?: ReactNode }).children;

/** The first one is the drawing, and the other its words. */
const findParts = (node: ReactNode): Partial<PaperPicture> =>
  Children.toArray(node).reduce<Partial<PaperPicture>>((found, child) => {
    if (!isValidElement(child)) return found;
    const { type, props } = child;
    if (type === Picture) {
      const { width, height, children } = props as Props<typeof Picture>;
      return {
        ...found,
        width,
        height,
        draw: all(readPieces(children, hasGrayCircle(children))),
      };
    }
    if (type === Caption)
      return { ...found, caption: (props as Props<typeof Caption>).children };
    return { ...found, ...findParts(contentsOf(type, props)) };
  }, {});

/** The picture of this name or element, or null if there is none. */
export const paperPicture = (name: ReactNode): PaperPicture | null => {
  const picture = typeof name === "string" ? PICTURES[name] : name;
  if (!isValidElement(picture)) return null;
  if (picture.type === NeighborSums) return neighborSums();
  if (picture.type === PlaceValues) return placeValues();
  if (picture.type === Columns)
    return columns(picture.props as Props<typeof Columns>);
  const { width, height, draw, ...rest } = findParts(picture);
  if (!width || !height || !draw)
    throw new Error(
      `paper can't show the picture ${typeof name === "string" ? name : "made for a page"}`,
    );
  return { ...rest, width, height, draw };
};
