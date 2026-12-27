import {
  Box,
  layoutTex,
  LEXEND,
  MathFont,
  MathWeight,
} from "~/lib/latex/layout";
import { parseMathText } from "~/lib/math";
import { Figure, FigureColor } from ".";

// Places everything in a drawing, for the screen and for paper. Lengths are in em, so 1 is the size of
// the text. x goes to the right and y down, both from the top left corner.

type Point = [x: number, y: number];

export interface Stroke {
  path: string;
  /** Of the line. 0 for a shape that is filled. */
  width: number;
  /** How long the dashes and the gaps between them are. */
  dash?: number;
  ink: "line" | "faint" | "shade";
  color?: FigureColor;
}

export interface Label {
  box: Box;
  /** Where it starts, and its baseline. */
  x: number;
  y: number;
  color?: FigureColor;
}

export interface Drawing {
  width: number;
  height: number;
  /** In the order to draw them. All labels come on top. */
  strokes: Stroke[];
  labels: Label[];
}

const MOST: Point = [13, 8];
const LINE = 0.09;
const THIN = 0.05;
const THICK = 0.17;
const DOT = 0.26;
/** Between a line and its label. */
const GAP = 0.3;
const CORNER = 0.7;
const ANGLE = 1.25;
const MARK = 0.32;
const ARROW = 0.6;
const EDGE = 0.12;
/** The shortest piece of a grid line that stays beside a label. */
const STUB = 0.5;
/** How high the letters without a tail are, on average. */
const LETTERS = 0.7;

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const moved = (a: Point, by: Point, times = 1): Point => [
  a[0] + by[0] * times,
  a[1] + by[1] * times,
];
const length = ([x, y]: Point) => Math.hypot(x, y);
const unit = (a: Point): Point => {
  const size = length(a) || 1;
  return [a[0] / size, a[1] / size];
};
const middle = (a: Point, b: Point): Point => [
  (a[0] + b[0]) / 2,
  (a[1] + b[1]) / 2,
];
/** In degrees, counterclockwise from the right. y goes down. */
const toward = (degrees: number): Point => [
  Math.cos((degrees * Math.PI) / 180),
  -Math.sin((degrees * Math.PI) / 180),
];
const degreesOf = ([x, y]: Point) => (Math.atan2(-y, x) * 180) / Math.PI;

const write = (...points: Point[]) =>
  points
    .flat()
    .map((n) => (Math.round(n * 1000) / 1000).toString())
    .join(" ");
const polyline = ([first, ...rest]: Point[]) =>
  `M${write(first)}${rest.map((point) => `L${write(point)}`).join("")}`;

/** Made of curves, because PDFs have no circles. */
const arcPath = (center: Point, radius: number, from: number, to: number) => {
  const pieces = Math.max(1, Math.ceil(Math.abs(to - from) / 90));
  const step = (to - from) / pieces;
  const pull = (4 / 3) * Math.tan((step * Math.PI) / 720) * radius;
  const at = (degrees: number) => moved(center, toward(degrees), radius);
  let path = write(at(from));
  for (let i = 0; i < pieces; i++) {
    const [start, end] = [from + i * step, from + (i + 1) * step];
    path += `C${write(
      moved(at(start), toward(start + 90), pull),
      moved(at(end), toward(end + 90), -pull),
      at(end),
    )}`;
  }
  return path;
};
const circlePath = (center: Point, radius: number) =>
  `M${arcPath(center, radius, 0, 360)}Z`;

/** Text and formulas on one line. */
const textBox = (source: string, weight: MathWeight, font: MathFont): Box => {
  const line = parseMathText(source, weight, font);
  if (!line) throw new Error(`can't draw "${source}"`);
  const boxes = line.words.flatMap((word, i) =>
    word.flatMap((piece, j) => {
      const space = i && !j ? 0.27 : 0;
      const found =
        piece.type === "tex"
          ? piece.boxes
          : layoutTex(
              [{ type: "text", text: piece.text }],
              piece.bold ? 700 : weight,
              Infinity,
              font,
            );
      return found.map((box, k) => ({ box, space: k ? 0 : space }));
    }),
  );
  let width = 0;
  const shapes = boxes.flatMap(({ box, space }) => {
    const x = width + space;
    width = x + box.width;
    return box.shapes.map((shape) => ({ ...shape, x: shape.x + x }));
  });
  return {
    width,
    height: Math.max(LETTERS, ...boxes.map(({ box }) => box.height)),
    depth: Math.max(0, ...boxes.map(({ box }) => box.depth)),
    shapes,
  };
};

/** The pieces of a line that are outside of these circles, so that empty dots stay empty. */
const cutOut = (a: Point, b: Point, holes: Point[]): [Point, Point][] => {
  const whole = length(minus(b, a));
  const way = unit(minus(b, a));
  let pieces: [number, number][] = [[0, whole]];
  for (const hole of holes) {
    const [x, y] = minus(hole, a);
    const along = x * way[0] + y * way[1];
    const beside = Math.abs(x * way[1] - y * way[0]);
    if (beside >= DOT) continue;
    const half = Math.sqrt(DOT ** 2 - beside ** 2);
    pieces = pieces.flatMap(([from, to]): [number, number][] => [
      [from, Math.min(to, along - half)],
      [Math.max(from, along + half), to],
    ]);
    pieces = pieces.filter(([from, to]) => to - from > 1e-6);
  }
  return pieces.map(([from, to]) => [moved(a, way, from), moved(a, way, to)]);
};

/** The pieces of a line that aren't behind this label, so that a grid doesn't run through letters. */
const cutBehind = (
  a: Point,
  b: Point,
  { box, x, y }: Label,
): [Point, Point][] => {
  const low: Point = [x - EDGE, y - box.height - EDGE];
  const high: Point = [x + box.width + EDGE, y + box.depth + EDGE];
  const way = minus(b, a);
  let [enter, leave] = [0, 1];
  for (const i of [0, 1] as const) {
    if (Math.abs(way[i]) < 1e-9) {
      if (a[i] <= low[i] || a[i] >= high[i]) return [[a, b]];
      continue;
    }
    const [one, two] = [(low[i] - a[i]) / way[i], (high[i] - a[i]) / way[i]];
    enter = Math.max(enter, Math.min(one, two));
    leave = Math.min(leave, Math.max(one, two));
  }
  if (enter >= leave) return [[a, b]];
  const pieces: [Point, Point][] = [];
  // A short rest beside a number would look like a minus sign.
  const least = STUB / length(way);
  if (enter > least) pieces.push([a, moved(a, way, enter)]);
  if (1 - leave > least) pieces.push([moved(a, way, leave), b]);
  return pieces;
};

const pointsIn = (item: Figure["items"][number]): Point[] => {
  const around = ([x, y]: Point, r: number): Point[] => [
    [x - r, y - r],
    [x + r, y + r],
  ];
  /** The ends, and where it is highest, lowest and so on. */
  const alongArc = (center: Point, r: number, from: number, to: number) =>
    [from, to, ...[-360, -270, -180, -90, 0, 90, 180, 270, 360, 450, 540]]
      .filter((x) => x >= Math.min(from, to) && x <= Math.max(from, to))
      .map((x): Point => {
        const [dx, dy] = toward(x);
        return [center[0] + dx * r, center[1] - dy * r];
      });
  switch (item.type) {
    case "line":
    case "outline":
      return item.points;
    case "shaded":
      return item.loops.flatMap((loop) =>
        Array.isArray(loop)
          ? loop
          : loop.from === undefined || loop.to === undefined
            ? around(loop.center, loop.radius)
            : [
                loop.center,
                ...alongArc(loop.center, loop.radius, loop.from, loop.to),
              ],
      );
    case "circle":
      return around(item.center, item.radius);
    case "arc":
      return alongArc(item.center, item.radius, item.from, item.to);
    case "dot":
    case "name":
    case "text":
      return [item.at];
    default:
      return item.points;
  }
};

/** Fails if something in it can't be drawn. */
export const layoutFigure = (
  { items, size = MOST }: Figure,
  weight: MathWeight = 500,
  font = LEXEND,
): Drawing => {
  const all = items.flatMap(pointsIn);
  const [xs, ys] = [all.map(([x]) => x), all.map(([, y]) => y)];
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [bottom, top] = [Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(
    size[0] / (right - left || 1e-9),
    size[1] / (top - bottom || 1e-9),
  );
  const at = ([x, y]: Point): Point => [(x - left) * scale, (top - y) * scale];
  const center: Point = [
    ((right - left) * scale) / 2,
    ((top - bottom) * scale) / 2,
  ];
  /** The arcs that are drawn so far. Those side by side get different sizes, to look like two angles. */
  const arcs: { corner: Point; radius: number; ways: number[] }[] = [];
  const holes = items.flatMap((item) =>
    item.type === "dot" && item.open ? [at(item.at)] : [],
  );

  const strokes: Stroke[] = [];
  const labels: Label[] = [];
  const thinLines: { stroke: Stroke; pieces: [Point, Point][] }[] = [];
  let corners: Point[] = [];
  /** Of the item that is being drawn. */
  let color: FigureColor | undefined;
  const cover = (...points: Point[]) => {
    corners = [...corners, ...points];
  };
  const draw = (path: string, look: Partial<Stroke> = {}) => {
    strokes.push({
      path,
      width: LINE,
      ink: "line",
      ...look,
      ...(color && { color }),
    });
  };
  const label = (source: string, place: (box: Box) => Point) => {
    const box = textBox(source, weight, font);
    // The middle of the label.
    const [x, y] = place(box);
    const start = x - box.width / 2;
    const base = y + (box.height - box.depth) / 2;
    labels.push({ box, x: start, y: base, ...(color && { color }) });
    cover([start, base - box.height], [start + box.width, base + box.depth]);
  };
  /** How far the middle of a label must be from a point in this direction, to stay clear of it. */
  const reach = ({ width, height, depth }: Box, [x, y]: Point) =>
    (Math.abs(x) * width + Math.abs(y) * (height + depth)) / 2;
  const arrow = (from: Point, to: Point, width: number) => {
    const way = unit(minus(to, from));
    const side: Point = [-way[1], way[0]];
    const back = moved(to, way, -ARROW);
    const half = ARROW * 0.42 + width / 3;
    draw(
      `${polyline([to, moved(back, side, half), moved(back, side, -half)])}Z`,
      { width: 0 },
    );
    return back;
  };

  for (const item of items) {
    color = item.color;
    switch (item.type) {
      case "line": {
        const points = item.points.map(at);
        cover(...points);
        const width =
          item.look === "thick" ? THICK : item.look === "thin" ? THIN : LINE;
        const last = points.length - 1;
        // The line ends inside its arrow, so that the tip is sharp.
        if (item.arrows)
          points[last] = arrow(points[last - 1], points[last], width);
        if (item.arrows === "both")
          points[0] = arrow(points[1], points[0], width);
        const isCut = holes.length > 0;
        const path = isCut
          ? points
              .slice(1)
              .flatMap((point, i) => cutOut(points[i], point, holes))
              .map(polyline)
              .join("")
          : polyline(points);
        draw(path, {
          width,
          ...(item.look === "thin" && { ink: "faint" }),
          ...(item.look === "dashed" && { dash: 0.35 }),
        });
        if (item.look === "thin")
          thinLines.push({
            stroke: strokes[strokes.length - 1],
            pieces: points.slice(1).map((point, i) => [points[i], point]),
          });
        break;
      }
      case "outline":
        cover(...item.points.map(at));
        draw(`${polyline(item.points.map(at))}Z`);
        break;
      case "shaded":
        cover(...pointsIn(item).map(at));
        draw(
          item.loops
            .map((loop) => {
              if (Array.isArray(loop)) return `${polyline(loop.map(at))}Z`;
              const radius = loop.radius * scale;
              const from = at(loop.center);
              return loop.from === undefined || loop.to === undefined
                ? circlePath(from, radius)
                : `M${write(from)}L${arcPath(from, radius, loop.from, loop.to)}Z`;
            })
            .join(""),
          { width: 0, ink: "shade" },
        );
        break;
      case "circle":
        cover(...pointsIn(item).map(at));
        draw(circlePath(at(item.center), item.radius * scale));
        break;
      case "arc":
        cover(...pointsIn(item).map(at));
        draw(
          `M${arcPath(at(item.center), item.radius * scale, item.from, item.to)}`,
        );
        break;
      case "dot": {
        const point = at(item.at);
        cover(moved(point, [-DOT, -DOT]), moved(point, [DOT, DOT]));
        draw(circlePath(point, DOT), item.open ? {} : { width: 0 });
        break;
      }
      case "corner": {
        const [p, q, r] = item.points.map(at);
        const [a, b] = [minus(p, q), minus(r, q)];
        const side = Math.min(CORNER, length(a) * 0.35, length(b) * 0.35);
        const [one, two] = [unit(a), unit(b)].map((way) => moved(q, way, side));
        draw(polyline([one, moved(one, unit(b), side), two]), { width: 0.07 });
        break;
      }
      case "angle": {
        const [p, q, r] = item.points.map(at);
        const [a, b] = [minus(p, q), minus(r, q)];
        const from = degreesOf(a);
        // The angle that is below 180°.
        const turn = ((((degreesOf(b) - from + 180) % 360) + 360) % 360) - 180;
        const ways = [a, b].map((x) => Math.round(degreesOf(x) + 360) % 360);
        const beside = arcs.filter(
          (x) =>
            length(minus(x.corner, q)) < 0.01 &&
            x.ways.some((way) => ways.includes(way)),
        );
        const size = beside.some((x) => x.radius === ANGLE)
          ? ANGLE + 0.35
          : ANGLE;
        arcs.push({ corner: q, radius: size, ways });
        const radius = Math.min(
          item.radius ?? size,
          length(a) * 0.4,
          length(b) * 0.4,
        );
        draw(`M${arcPath(q, radius, from, from + turn)}`, { width: 0.07 });
        const way = toward(from + turn / 2);
        label(item.text, (box) => {
          // In a narrow angle the text needs to be further out, where there is room for it.
          const half = (Math.abs(turn) / 2) * (Math.PI / 180);
          const across =
            Math.max(
              ...[a, b].map((side) => {
                const [x, y] = unit(side);
                return reach(box, [y, x]);
              }),
            ) + 0.22;
          const out = reach(box, way);
          return moved(
            q,
            way,
            Math.max(radius + 0.18 + out, across / Math.sin(half)),
          );
        });
        break;
      }
      case "marks": {
        const [p, q] = item.points.map(at);
        const way = unit(minus(q, p));
        const side: Point = [-way[1], way[0]];
        const mid = middle(p, q);
        const strokesOf = Array.from({ length: item.count }, (_, i) => {
          const place = moved(mid, way, (i - (item.count - 1) / 2) * 0.24);
          return polyline([
            moved(place, side, MARK),
            moved(place, side, -MARK),
          ]);
        });
        draw(strokesOf.join(""));
        break;
      }
      case "side": {
        const [p, q] = item.points.map(at);
        const [x, y] = unit(minus(q, p));
        // On the right of the way. y goes down here.
        const out: Point = [-y, x];
        label(item.text, (box) =>
          moved(middle(p, q), out, GAP + reach(box, out)),
        );
        break;
      }
      case "name": {
        const point = at(item.at);
        const way =
          item.toward === undefined
            ? unit(minus(point, center))
            : toward(item.toward);
        const isAtDot = items.some(
          (x) => x.type === "dot" && length(minus(at(x.at), point)) < 0.01,
        );
        label(item.text, (box) =>
          moved(point, way, (isAtDot ? DOT : 0) + 0.22 + reach(box, way)),
        );
        break;
      }
      case "text":
        label(item.text, () => at(item.at));
        break;
    }
  }

  for (const { stroke, pieces } of thinLines)
    stroke.path = labels
      .reduce(
        (left, label) => left.flatMap(([a, b]) => cutBehind(a, b, label)),
        pieces,
      )
      .map(polyline)
      .join("");

  const x0 = Math.min(...corners.map(([x]) => x)) - EDGE;
  const y0 = Math.min(...corners.map(([, y]) => y)) - EDGE;
  const shift: Point = [-x0, -y0];
  return {
    width: Math.max(...corners.map(([x]) => x)) + EDGE - x0,
    height: Math.max(...corners.map(([, y]) => y)) + EDGE - y0,
    strokes: strokes.map((stroke) => ({
      ...stroke,
      path: stroke.path.replace(
        /(-?[\d.]+) (-?[\d.]+)/g,
        (_, x: string, y: string) =>
          write(moved([Number(x), Number(y)], shift)),
      ),
    })),
    labels: labels.map((label) => ({
      ...label,
      x: label.x + shift[0],
      y: label.y + shift[1],
    })),
  };
};
