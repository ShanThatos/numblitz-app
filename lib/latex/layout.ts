import GLYPHS from "./glyphs.json";
import { Kind, TexNode } from "./parse";

/**
 * Places the characters of a formula the way TeX does, and returns outlines to
 * draw. Lengths are in em: 1 is the font size. y is the distance above the
 * baseline.
 */
export interface Box {
  width: number;
  /** Above the baseline. */
  height: number;
  /** Below the baseline. */
  depth: number;
  shapes: Shape[];
}

interface Shape {
  x: number;
  y: number;
  scale: number;
  /** An outline in thousandths of an em. */
  path: string;
  /** The character it draws, and its size. Lines have none. */
  char?: string;
  width: number;
  height: number;
  /** Part of what the step is about. */
  marked?: boolean;
  /** Letters that stand for numbers lean to the right. */
  slanted?: boolean;
  /** Comes in one weight only, so it needs help to look bold. */
  thin?: boolean;
}

/** The app's font, Lexend, comes in these weights. */
export type MathWeight = 400 | 500 | 600 | 700;
type Glyph = [width: number, height: number, depth: number, path: string];
type Glyphs = Record<string, Glyph | undefined>;

/** Outlines that `scripts/bundle-glyphs.js` wrote, and what goes with them. */
export interface MathFont {
  outlines: Record<string, Glyphs | undefined>;
  /** Halfway up a plus sign. */
  axis: number;
  /** How thick lines are. */
  rules: Record<MathWeight, number>;
}

export const LEXEND: MathFont = {
  outlines: GLYPHS as unknown as MathFont["outlines"],
  axis: 0.292,
  rules: { 400: 0.08, 500: 0.09, 600: 0.1, 700: 0.11 },
};

interface Style {
  weight: MathWeight;
  font: MathFont;
  /** Inside a small fraction, a power or a base. */
  small: boolean;
}

export const SLANT = 0.18;
const EMPTY: Box = { width: 0, height: 0, depth: 0, shapes: [] };

const rectangle = (
  x: number,
  y: number,
  width: number,
  height: number,
): Shape => {
  const [w, h] = [width, height].map((n) => Math.round(n * 1000));
  return {
    x,
    y,
    scale: 1,
    width,
    height,
    path: `M0 0L${w.toString()} 0L${w.toString()} ${h.toString()}L0 ${h.toString()}Z`,
  };
};

const SIZES = ["size1", "size2", "size3", "size4"] as const;

const character = (
  char: string,
  { font: { outlines }, weight }: Pick<Style, "font" | "weight">,
  {
    size,
    italic = false,
  }: { size?: (typeof SIZES)[number]; italic?: boolean } = {},
): Box => {
  // A font without letters that lean gets them by leaning its others.
  const leaning = italic
    ? outlines[`italic${weight.toString()}`]?.[char]
    : undefined;
  const own = leaning ?? outlines[size ?? weight]?.[char];
  const glyph = own ?? outlines.signs?.[char];
  if (!glyph) return EMPTY;
  const [width, height, depth] = glyph.map((n) => Number(n) / 1000);
  const thin = !own || !!size;
  return {
    width,
    height,
    depth,
    shapes: [
      {
        x: 0,
        y: 0,
        scale: 1,
        path: glyph[3],
        char,
        width,
        height,
        slanted: italic && !leaning,
        thin,
      },
    ],
  };
};

const place = (box: Box, x: number, y: number, scale = 1): Box => ({
  width: box.width * scale,
  height: box.height * scale + y,
  depth: box.depth * scale - y,
  shapes: box.shapes.map((shape) => ({
    ...shape,
    x: shape.x * scale + x,
    y: shape.y * scale + y,
    scale: shape.scale * scale,
    width: shape.width * scale,
    height: shape.height * scale,
  })),
});

const overlay = (width: number, ...boxes: Box[]): Box => ({
  width,
  height: Math.max(0, ...boxes.map((box) => box.height)),
  depth: Math.max(0, ...boxes.map((box) => box.depth)),
  shapes: boxes.flatMap((box) => box.shapes),
});

/** The smallest version of a bracket or root sign that is tall enough. */
const tallEnough = (char: string, tall: number, style: Style) => {
  const boxes = [undefined, ...SIZES].map((size) =>
    character(char, style, { size }),
  );
  return boxes.find((box) => box.height + box.depth >= tall) ?? boxes[4];
};

const THIN = 0.1667;
const MEDIUM = 0.2222;
const THICK = 0.2778;

const spaceBetween = (left: Kind, right: Kind, small: boolean) => {
  if (small) return 0;
  if (left === "rel" || right === "rel") {
    return left === right || left === "open" || right === "close" ? 0 : THICK;
  }
  if (left === "bin" || right === "bin") return MEDIUM;
  if (left === "punct") return THIN;
  if (left === "inner") return right === "close" ? 0 : THIN;
  if (right === "inner") return left === "open" ? 0 : THIN;
  return 0;
};

const kindOf = (node: TexNode): Kind => {
  switch (node.type) {
    case "symbol":
      return node.kind;
    case "delimited":
      return node.open === "|" ? "ord" : "inner";
    case "script":
      return kindOf(node.base);
    case "marked":
      return node.body.length === 1 ? kindOf(node.body[0]) : "ord";
    default:
      return "ord";
  }
};

/**
 * What a blank between two numbers stands for: <, > or = in 1 + 4 □ 7, and
 * an operation in 8 □ 2 = 4. Any other blank is a number.
 */
const kindOfBlank = (nodes: TexNode[], at: number): Kind => {
  const near = [nodes.slice(0, at).reverse(), nodes.slice(at + 1)].map((side) =>
    side.find(({ type }) => type !== "space"),
  );
  const [isAfter, isBefore] = near.map(
    (node, i) =>
      !!node &&
      node.type !== "blank" &&
      ["ord", "inner", i ? "open" : "close"].includes(kindOf(node)),
  );
  if (!isAfter || !isBefore) return "ord";
  return nodes.some((node) => kindOf(node) === "rel") ? "bin" : "rel";
};

/** The kinds of a row. A sign with nothing before it is not an operation. */
const kindsOf = (nodes: TexNode[]) => {
  const kinds: Kind[] = [];
  for (const [i, node] of nodes.entries()) {
    const kind = node.type === "blank" ? kindOfBlank(nodes, i) : kindOf(node);
    const previous = kinds.at(-1);
    const isSign =
      kind === "bin" &&
      (previous === undefined ||
        ["bin", "rel", "open", "punct"].includes(previous));
    if (kind === "rel" && previous === "bin") kinds[kinds.length - 1] = "ord";
    kinds.push(isSign ? "ord" : kind);
  }
  return kinds;
};

/** Puts parentheses around a box, as tall as it needs. */
const fenced = (
  open: string,
  close: string,
  body: Box,
  style: Style,
): [number, ...Box[]] => {
  const { axis } = style.font;
  const tall = 2 * Math.max(body.height - axis, body.depth + axis);
  const [left, right] = [open, close].map((char) => {
    const box = tallEnough(char, tall * 0.88, style);
    return { box, y: axis - (box.height - box.depth) / 2 };
  });
  return [
    left.box.width + body.width + right.box.width,
    place(left.box, 0, left.y),
    place(body, left.box.width, 0),
    place(right.box, left.box.width + body.width, right.y),
  ];
};

const nodeBox = (node: TexNode, style: Style): Box => {
  const { axis, rules } = style.font;
  const rule = rules[style.weight];
  switch (node.type) {
    case "symbol":
      return character(node.char, style, { italic: node.italic });
    case "text": {
      let width = 0;
      const boxes = Array.from(node.text, (char) => {
        const box =
          char === " " ? { ...EMPTY, width: 0.25 } : character(char, style);
        const placed = place(box, width, 0);
        width += box.width;
        return placed;
      });
      return overlay(width, ...boxes);
    }
    case "space":
      return { ...EMPTY, width: node.width };
    case "blank": {
      // As tall as a digit with some room around it.
      const [side, bottom, width, height] = [0.1, -0.09, 0.8, 0.84];
      const line = rule * 0.75;
      return {
        width: width + 2 * side,
        height: bottom + height,
        depth: -bottom,
        shapes: [
          rectangle(side, bottom, width, line),
          rectangle(side, bottom + height - line, width, line),
          rectangle(side, bottom, line, height),
          rectangle(side + width - line, bottom, line, height),
        ],
      };
    }
    case "group":
      return rowBox(node.body, style);
    case "marked": {
      const box = rowBox(node.body, style);
      return {
        ...box,
        shapes: box.shapes.map((shape) => ({ ...shape, marked: true })),
      };
    }
    case "frac": {
      // A little larger than in TeX, so that it stays readable on a phone.
      const scale = node.large ? 1 : 0.8;
      const inside = { ...style, small: !node.large };
      const gap = node.large ? 0.2 : 0.13;
      const top = place(rowBox(node.top, inside), 0, 0, scale);
      const bottom = place(rowBox(node.bottom, inside), 0, 0, scale);
      const width = Math.max(top.width, bottom.width) + 0.1;
      const side = 0.1;
      return overlay(
        width + 2 * side,
        place(
          top,
          side + (width - top.width) / 2,
          axis + rule / 2 + gap + top.depth,
        ),
        place(
          bottom,
          side + (width - bottom.width) / 2,
          axis - rule / 2 - gap - Math.max(bottom.height, 0.666 * scale),
        ),
        {
          ...EMPTY,
          shapes: [rectangle(side, axis - rule / 2, width, rule)],
        },
      );
    }
    case "binom": {
      const scale = node.large ? 1 : 0.8;
      const inside = { ...style, small: !node.large };
      const gap = node.large ? 0.14 : 0.1;
      const top = place(rowBox(node.top, inside), 0, 0, scale);
      const bottom = place(rowBox(node.bottom, inside), 0, 0, scale);
      const width = Math.max(top.width, bottom.width);
      const digit = 0.666 * scale;
      const stack = overlay(
        width,
        place(top, (width - top.width) / 2, axis + gap + top.depth),
        place(
          bottom,
          (width - bottom.width) / 2,
          axis - gap - Math.max(bottom.height, digit),
        ),
      );
      return overlay(...fenced("(", ")", stack, style));
    }
    case "matrix": {
      const rows = node.rows.map((row) => row.map((c) => rowBox(c, style)));
      const widths = rows[0].map((_, i) =>
        Math.max(...rows.map((row) => row[i].width)),
      );
      const [gap, side] = [0.8, 0.12];
      const width =
        widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
      // Rows of numbers are 1.15 apart, and more where something is taller.
      const heights = rows.map((row) =>
        Math.max(0.7, ...row.map(({ height }) => height)),
      );
      const depths = rows.map((row) =>
        Math.max(0.05, ...row.map(({ depth }) => depth)),
      );
      const total =
        heights.reduce((sum, height, i) => sum + height + depths[i], 0) +
        0.4 * (rows.length - 1);
      let top = axis + total / 2;
      const cells: Box[] = [];
      for (const [i, row] of rows.entries()) {
        let left = side;
        for (const [j, cell] of row.entries()) {
          const middle = left + (widths[j] - cell.width) / 2;
          cells.push(place(cell, middle, top - heights[i]));
          left += widths[j] + gap;
        }
        top -= heights[i] + depths[i] + 0.4;
      }
      const table = overlay(width + 2 * side, ...cells);
      return overlay(...fenced("(", ")", table, style));
    }
    case "script": {
      const mark = node.sup?.[0];
      if (mark?.type === "symbol" && mark.char === "∘") {
        const base = nodeBox(node.base, style);
        const degree = character("°", style);
        return overlay(
          base.width + degree.width,
          base,
          place(degree, base.width, 0),
        );
      }
      const base = nodeBox(node.base, style);
      const isSymbol = node.base.type === "symbol";
      const boxes = [base];
      let width = base.width;
      const add = (nodes: TexNode[], y: number) => {
        const box = place(
          rowBox(nodes, { ...style, small: true }),
          base.width + 0.03,
          y,
          0.7,
        );
        boxes.push(box);
        width = Math.max(width, base.width + 0.03 + box.width + 0.05);
      };
      if (node.sup) {
        add(node.sup, isSymbol ? 0.4 : Math.max(0.4, base.height - 0.34));
      }
      if (node.sub) add(node.sub, isSymbol ? -0.2 : -base.depth - 0.15);
      return overlay(width, ...boxes);
    }
    case "delimited": {
      const body = rowBox(node.body, style);
      if (node.open === "|") {
        // Bars around a fraction are plain lines, as tall as it.
        const bar = character("|", style);
        const height = Math.max(bar.height, body.height + 0.05);
        const depth = Math.max(bar.depth, body.depth + 0.05);
        const isTall = height > bar.height || depth > bar.depth;
        const side = isTall
          ? overlay(bar.width, {
              ...EMPTY,
              height,
              depth,
              shapes: [
                rectangle((bar.width - rule) / 2, -depth, rule, height + depth),
              ],
            })
          : bar;
        return overlay(
          2 * bar.width + body.width,
          side,
          place(body, bar.width, 0),
          place(side, bar.width + body.width, 0),
        );
      }
      return overlay(...fenced(node.open, node.close, body, style));
    }
    case "sqrt": {
      const body = rowBox(node.body, style);
      const height = Math.max(body.height, 0.65) + 0.13;
      const sign = tallEnough("√", height + Math.max(body.depth, 0.05), style);
      const root = overlay(
        sign.width + body.width + 0.05,
        place(sign, 0, height + 0.04 - sign.height),
        place(body, sign.width, 0),
        {
          ...EMPTY,
          shapes: [
            rectangle(sign.width - 0.01, height, body.width + 0.05, 0.04),
          ],
        },
      );
      if (!node.index) return root;
      // The 3 of a cube root sits on the short arm of the sign.
      const index = place(
        rowBox(node.index, { ...style, small: true }),
        0,
        0.42,
        0.55,
      );
      const before = Math.max(0, index.width - sign.width * 0.5);
      return overlay(before + root.width, index, place(root, before, 0));
    }
    case "over": {
      const body = rowBox(node.body, style);
      const line = rectangle(0.02, body.height + 0.09, body.width - 0.04, rule);
      return {
        ...body,
        height: body.height + 0.09 + rule,
        shapes: [...body.shapes, line],
      };
    }
    case "under": {
      const body = rowBox(node.body, style);
      const y = -body.depth - (body.depth > 0.2 ? 0.17 : 0.1) - rule;
      return {
        ...body,
        depth: -y,
        shapes: [...body.shapes, rectangle(0, y, body.width, rule)],
      };
    }
    case "boxed": {
      const body = rowBox(node.body, style);
      const pad = 0.16;
      const width = body.width + 2 * pad;
      const [bottom, top] = [-body.depth - pad, body.height + pad];
      const side = top - bottom;
      return {
        width: width + 0.08,
        height: top,
        depth: -bottom,
        shapes: [
          ...place(body, pad + 0.04, 0).shapes,
          rectangle(0.04, bottom, width, rule),
          rectangle(0.04, top - rule, width, rule),
          rectangle(0.04, bottom, rule, side),
          rectangle(0.04 + width - rule, bottom, rule, side),
        ],
      };
    }
    case "cancel": {
      const body = rowBox(node.body, style);
      const [w, h] = [body.width + 0.06, body.height + 0.1].map((n) =>
        Math.round(n * 1000),
      );
      return {
        ...body,
        shapes: [
          ...body.shapes,
          {
            x: -0.03,
            y: -0.05,
            scale: 1,
            width: body.width,
            height: body.height,
            path: `M-20 0L40 -60L${(w + 20).toString()} ${(h - 60).toString()}L${(w - 40).toString()} ${h.toString()}Z`,
            marked: true,
          },
        ],
      };
    }
  }
};

/** How wide the part before the first =, < and so on is. 0 without one. */
export const widthBeforeRelation = (nodes: TexNode[], weight: MathWeight) => {
  const at = kindsOf(nodes).indexOf("rel");
  const style = { weight, font: LEXEND, small: false };
  return at > 0 ? rowBox(nodes.slice(0, at), style).width : 0;
};

const rowBox = (nodes: TexNode[], style: Style): Box => {
  const kinds = kindsOf(nodes);
  let width = 0;
  const boxes = nodes.map((node, i) => {
    if (i && node.type !== "space" && nodes[i - 1].type !== "space") {
      width += spaceBetween(kinds[i - 1], kinds[i], style.small);
    }
    const box = nodeBox(node, style);
    const placed = place(box, width, 0);
    width += box.width;
    return placed;
  });
  return overlay(width, ...boxes);
};

/**
 * The formula in one piece, or in several when it is long, so that it can
 * continue on the next line after a sign.
 */
export const layoutTex = (
  nodes: TexNode[],
  weight: MathWeight = 400,
  longest = 7.8,
  font = LEXEND,
): Box[] => {
  const style = { weight, font, small: false };
  const whole = rowBox(nodes, style);
  if (whole.width <= longest) return [whole];
  const kinds = kindsOf(nodes);
  const pieces: TexNode[][] = [[]];
  let depth = 0;
  nodes.forEach((node, i) => {
    pieces[pieces.length - 1].push(node);
    if (kinds[i] === "open") depth++;
    if (kinds[i] === "close") depth--;
    const breaks = !depth && ["bin", "rel", "punct"].includes(kinds[i]);
    if (breaks && i < nodes.length - 1) pieces.push([]);
  });
  return pieces.map((piece, i) => {
    const isLast = i === pieces.length - 1;
    const body: TexNode[] = [...piece];
    const sign = piece.at(-1);
    // The space that TeX puts around the sign.
    const space = (node?: TexNode): TexNode => ({
      type: "space",
      width:
        node && kindOf(node) === "rel"
          ? THICK
          : node && kindOf(node) === "punct"
            ? THIN
            : MEDIUM,
    });
    if (isLast || !sign) return rowBox(body, style);
    if (kindOf(sign) !== "punct" && body.length > 1) {
      body.splice(-1, 0, space(sign));
    }
    return rowBox([...body, space(sign)], style);
  });
};

/** One outline for all shapes, `top` em above the baseline being y = 0. */
export const toPath = (shapes: Shape[], top: number) =>
  shapes
    .map(({ path, x, y, scale, slanted }) =>
      path.replace(/(-?\d+) (-?\d+)/g, (_, across: string, up: string) => {
        // Leans around the middle of a small letter, so that it stays centered.
        const lean = slanted ? (Number(up) - 260) * SLANT : 0;
        return [
          x * 1000 + (Number(across) + lean) * scale,
          (top - y) * 1000 - Number(up) * scale,
        ]
          .map((value) => Math.round(value).toString())
          .join(" ");
      }),
    )
    .join("");
