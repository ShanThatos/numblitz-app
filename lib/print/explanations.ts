import { createElement } from "react";
import { Pattern } from "~/components/screens/trick/Pattern";
import {
  COUNTING,
  CUBES,
  DIVISIBILITY,
  FOURS_AND_NINES,
  POWERS_OF_2,
  PRIMES,
  ROMAN,
  SQUARES,
} from "~/lib/charts";
import { DECIMAL_FAMILIES, decimalOf, percentOf } from "~/lib/decimals";
import { fromNotation, mathWidth } from "~/lib/math";
import {
  layoutProblem,
  LessonIdea,
  LessonSection,
  LessonStep,
  pairsOf,
  parseSoFar,
  trickPath,
  WorkedProblem,
} from "~/lib/trickPage";
import { rectPath } from "./outlines";
import {
  BOTTOM,
  drawBrand,
  drawCode,
  footer,
  MARGIN,
  NEXT_TOP,
  Printed,
  WIDTH,
} from "./page";
import { Pdf } from "./pdf";
import { paperPicture } from "./pictures";
import { Block, draw, Item, SANS, typeset } from "./typeset";

import type { Trick } from "~/api/tricks";

// The explanations of topics, made for paper: each topic starts a page and is read straight down, across
// the whole width. A part has its formula, one example worked out step by step with the words beside the
// math, and below that a row of shorter examples. A topic is drawn as large as its pages allow.

const TEXT = 10;
const PALE = 0.94;
/** Words that matter less. */
const SOFT = 0.35;
const HAIR = 0.8;
const COLUMN_GAP = 26;

interface Piece {
  height: number;
  /** Room below it, unless its page ends there. */
  gap: number;
  /** Whether the next piece must be on the same page. */
  keep?: boolean;
  draw: (pdf: Pdf, x: number, y: number) => void;
}

interface TextStyle {
  size?: number;
  weight?: 400 | 500 | 600 | 700;
  align?: "left" | "center";
  gray?: number;
}

const write = (
  text: string | Item[][],
  width: number,
  { size = TEXT, weight = 400 }: TextStyle = {},
) => typeset(text, { size, width, weight, font: SANS });

const piece = (
  height: number,
  drawIt: Piece["draw"],
  { gap = 8, keep = false } = {},
): Piece => ({ height, gap, keep, draw: drawIt });

const textPiece = (
  text: string,
  width: number,
  {
    gap,
    keep,
    align = "left",
    gray = 0,
    ...style
  }: TextStyle & { gap?: number; keep?: boolean } = {},
) => {
  const block = write(text, width, style);
  return piece(
    block.height,
    (pdf, x, y) => {
      const left = align === "center" ? x + width / 2 : x;
      draw(pdf, block, left, y, align, gray);
    },
    { gap, keep },
  );
};

/** Small headings, such as "Tip". */
const title = (text: string, width: number) =>
  textPiece(text, width, { size: 10.5, weight: 600, gap: 4, keep: true });

const heightOf = (pieces: Piece[]) =>
  pieces.reduce(
    (sum, x, i) => sum + x.height + (i < pieces.length - 1 ? x.gap : 0),
    0,
  );

/** Pieces, one below another, that stay together. */
const stack = (pieces: Piece[], options: { gap?: number } = {}) =>
  piece(
    heightOf(pieces),
    (pdf, x, y) => {
      let top = y;
      for (const part of pieces) {
        part.draw(pdf, x, top);
        top += part.height + part.gap;
      }
    },
    options,
  );

/** Side by side, from the same height or around the same middle. */
const beside = (
  parts: { piece: Piece; x: number }[],
  { gap = 8, isMiddle = false } = {},
) => {
  const height = Math.max(...parts.map((part) => part.piece.height));
  return piece(
    height,
    (pdf, x, y) => {
      for (const { piece: part, x: left } of parts)
        part.draw(
          pdf,
          x + left,
          y + (isMiddle ? (height - part.height) / 2 : 0),
        );
    },
    { gap },
  );
};

const columnWidth = (width: number, columns: number) =>
  (width - COLUMN_GAP * (columns - 1)) / columns;

/** Rows of things that start at the same height. */
const grid = <T>(
  items: T[],
  columns: number,
  width: number,
  make: (item: T, width: number) => Piece,
  gap = 14,
) => {
  const own = columnWidth(width, columns);
  return Array.from({ length: Math.ceil(items.length / columns) }, (_, i) =>
    beside(
      items.slice(i * columns, (i + 1) * columns).map((item, j) => ({
        piece: make(item, own),
        x: j * (own + COLUMN_GAP),
      })),
      { gap },
    ),
  );
};

const onPale = (inner: Piece, width: number, inset: number, gap = 12) =>
  piece(
    inner.height + 2 * inset,
    (pdf, x, y) => {
      const outline = rectPath(0, 0, width, inner.height + 2 * inset, 7);
      pdf.path(outline, { x, y, scale: 1 }, { fill: PALE });
      inner.draw(pdf, x, y + inset);
    },
    { gap },
  );

/** The largest size, up to `most`, at which text stays on one line. */
const fitting = (text: string, width: number, most: number, least = 7) => {
  let size = most;
  while (size > least && write(text, 9999, { size }).width > width) size -= 0.5;
  return size;
};

const centered = (
  text: string,
  width: number,
  most: number,
  style: TextStyle & { gap?: number } = {},
) =>
  textPiece(text, width, {
    size: fitting(text, width - 16, most, 9.5),
    align: "center",
    gap: 6,
    ...style,
  });

/** Cells beside each other, each with its middle in its share of the width. */
const cells = (
  texts: string[],
  width: number,
  {
    size = TEXT,
    weights = [],
    shares = texts.map(() => 1),
    height = 0,
    gap = 0,
    gray = 0,
  }: {
    size?: number;
    weights?: (400 | 600)[];
    shares?: number[];
    height?: number;
    gap?: number;
    gray?: number;
  } = {},
) => {
  const all = shares.reduce((sum, share) => sum + share, 0);
  const widths = shares.map((share) => (width * share) / all);
  const blocks = texts.map((text, i) =>
    text
      ? write(text, widths[i] - 4, {
          size: fitting(text, widths[i] - 6, size),
          weight: weights[i] ?? 400,
        })
      : null,
  );
  const tallest = Math.max(height, ...blocks.map((x) => (x?.height ?? 0) + 5));
  return piece(
    tallest,
    (pdf, x, y) => {
      let left = x;
      blocks.forEach((block, i) => {
        const top = y + (tallest - (block?.height ?? 0)) / 2;
        if (block) draw(pdf, block, left + widths[i] / 2, top, "center", gray);
        left += widths[i];
      });
    },
    { gap },
  );
};

/** Rows with a thin line between them. */
const rows = (list: Piece[], width: number): Piece[] =>
  list.map((row, i) =>
    piece(
      row.height,
      (pdf, x, y) => {
        row.draw(pdf, x, y);
        if (i < list.length - 1) pdf.shade(x, y + row.height, width, 0.5, HAIR);
      },
      { gap: i < list.length - 1 ? 0 : 14, keep: !i || i === list.length - 2 },
    ),
  );

const equations = (list: [string, string][], columns: number, width: number) =>
  rows(
    Array.from({ length: Math.ceil(list.length / columns) }, (_, i) => {
      const row = list.slice(i * columns, (i + 1) * columns);
      const filled = Array.from({ length: columns }, (_, j) => row.at(j));
      return cells(
        filled.map((x) =>
          x ? `${fromNotation(x[0])} = **${fromNotation(x[1])}**` : "",
        ),
        width,
        { height: 18 },
      );
    }),
    width,
  );

const titled = (name: string, inner: Piece[], width: number) =>
  stack([title(name, width), ...inner]);

const CHARTS: Partial<Record<string, (width: number) => Piece[]>> = {
  squares: (width) => equations(SQUARES, 4, width),
  cubes: (width) => [
    title("Cubes", width),
    ...equations(CUBES, 4, width),
    title("Powers of 2", width),
    ...equations(POWERS_OF_2, 4, width),
  ],
  primes: (width) =>
    rows(
      PRIMES.map(({ ten, primes }) =>
        cells([ten, ...[0, 1, 2, 3].map((i) => primes.at(i) ?? "")], width, {
          size: 11,
          weights: [400, 600, 600, 600, 600],
          height: 20,
        }),
      ),
      width,
    ),
  roman: (width) => [
    ...equations(ROMAN, 4, width),
    title("Fours and Nines", width),
    ...equations(FOURS_AND_NINES, 3, width),
  ],
  div: (width) => {
    const list = DIVISIBILITY.map(([divisor, rule, remainder]) => {
      const number = write(divisor.toString(), 24, { size: 12, weight: 700 });
      const block = write(remainder ? `${rule} *` : rule, width - 34);
      return piece(block.height + 8, (pdf, x, y) => {
        const baseline = y + 4 + block.lines[0].baseline;
        draw(pdf, number, x + 12, baseline - number.baseline, "center");
        draw(pdf, block, x + 34, y + 4);
      });
    });
    return [
      ...rows(list, width),
      textPiece("* This rule also finds the remainder.", width, {
        size: 9,
        gray: SOFT,
      }),
    ];
  },
  count: (width) => [
    textPiece("Here are the same numbers in three bases.", width, {
      keep: true,
    }),
    ...rows(
      COUNTING.map((row, i) =>
        cells(
          row,
          width,
          i ? { size: 10.5 } : { weights: [600, 600, 600], height: 18 },
        ),
      ),
      width,
    ),
  ],
  fdp: (width) =>
    grid(DECIMAL_FAMILIES, 2, width, ({ name, fractions }, own) =>
      titled(
        name,
        rows(
          fractions.map(([top, bottom]) =>
            cells(
              [
                `{${top.toString()}/${bottom.toString()}}`,
                decimalOf(top, bottom),
                percentOf(top, bottom),
              ].map((x) => fromNotation(x)),
              own,
              { weights: [600, 400, 400], size: 10.5 },
            ),
          ),
          own,
        ),
        own,
      ),
    ),
};

/** One below each digit that turns into another. */
const arrows = (count: number, width: number) =>
  piece(
    13,
    (pdf, x, y) => {
      for (let i = 0; i < count; i++)
        pdf.path(
          "M0 0L0 11M-3.5 7.5L0 11L3.5 7.5",
          { x: x + ((i + 0.5) * width) / count, y, scale: 1 },
          { stroke: 0, width: 1 },
        );
    },
    { gap: 1 },
  );

const MOST_FORMULA = 330;
const RIGHT_TO_LEFT = "Write the answer from right to left.";

/** What the letters, parts and digits of a formula are, below it. */
const formulaPiece = (section: LessonSection, width: number) => {
  const { formula, parts, letters, groups, rightToLeft } = section;
  const narrow = Math.min(width, MOST_FORMULA);
  // Two stand evenly around the middle of the formula.
  const shares = parts?.map(([name, math]) =>
    parts.length === 2 ? 1 : Math.max(mathWidth(name), mathWidth(math), 2),
  );
  const inMiddle = (inner: Piece): Piece => ({
    ...inner,
    draw: (pdf, x, y) => {
      inner.draw(pdf, x + (width - narrow) / 2, y);
    },
  });
  const pieces = [
    ...(formula ?? []).map((line) =>
      centered(line, width, 17, { weight: 500, gap: 7 }),
    ),
    ...(parts
      ? [
          cells(
            parts.map(([name]) => name),
            narrow,
            { size: 9, shares, gray: SOFT },
          ),
          cells(
            parts.map(([, math]) => math),
            narrow,
            { size: 12, shares, gap: 6 },
          ),
        ].map(inMiddle)
      : []),
    ...(groups
      ? [
          cells(
            groups.map(([from]) => from),
            narrow,
            { size: 13 },
          ),
          arrows(groups.length, narrow),
          cells(
            groups.map(([, to]) => to),
            narrow,
            { size: 13, weights: groups.map(() => 600 as const), gap: 6 },
          ),
        ].map(inMiddle)
      : []),
    ...(letters ?? []).map((letter) =>
      centered(letter, width, 9.5, { gap: 3 }),
    ),
    ...(rightToLeft
      ? [
          centered(RIGHT_TO_LEFT, width, 9.5, {
            gray: SOFT,
          }),
        ]
      : []),
  ];
  return pieces.length ? stack(pieces) : null;
};

const TALLEST_PICTURE = 108;

const picturePiece = (
  { pattern, picture, caption }: LessonSection,
  width: number,
): Piece | null => {
  const drawing = pattern
    ? paperPicture(createElement(Pattern, { pattern }))
    : picture
      ? paperPicture(picture)
      : null;
  const words = [
    ...(drawing?.caption ? [fromNotation(drawing.caption)] : []),
    ...(caption ? [caption] : []),
  ].map((line) =>
    textPiece(line, width, { size: 9.5, align: "center", gap: 3 }),
  );
  const scale = drawing
    ? Math.min(0.62, width / drawing.width, TALLEST_PICTURE / drawing.height)
    : 1;
  const pieces = [
    ...(drawing
      ? [
          piece(drawing.height * scale, (pdf, x, y) => {
            const left = x + (width - drawing.width * scale) / 2;
            drawing.draw(pdf, left, y, scale);
          }),
        ]
      : []),
    ...words,
  ];
  return pieces.length ? stack(pieces) : null;
};

/** What the trick looks like at a glance: the formula, and a picture beside it. A pattern comes first. */
const lead = (section: LessonSection, width: number): Piece[] => {
  const inset = 9;
  const { pattern } = section;
  const hasPicture = !!(pattern ?? section.picture);
  if (section.rightToLeft && !section.formula && !hasPicture)
    return [
      textPiece(RIGHT_TO_LEFT, width, { gray: SOFT, gap: 10, keep: true }),
    ];
  const pictureWidth = hasPicture ? width * 0.42 : width;
  const picture = picturePiece(section, pictureWidth - 2 * inset);
  if (!picture || !hasPicture) {
    const parts = [formulaPiece(section, width), picture].filter(
      (x) => x !== null,
    );
    return parts.length
      ? [{ ...onPale(stack(parts), width, inset), keep: true }]
      : [];
  }
  const formula = formulaPiece(section, width - pictureWidth);
  const inner = formula
    ? beside(
        pattern
          ? [
              { piece: picture, x: inset },
              { piece: formula, x: pictureWidth },
            ]
          : [
              { piece: formula, x: 0 },
              { piece: picture, x: width - pictureWidth + inset },
            ],
        { isMiddle: true },
      )
    : beside([{ piece: picture, x: (width - pictureWidth) / 2 + inset }]);
  return [{ ...onPale(inner, width, inset), keep: true }];
};

const CELL = 24;

/** A rectangle cut into pieces, each its row times its column. */
const areaBox = (
  { top, left, cells: inner }: NonNullable<LessonIdea["box"]>,
  width: number,
) => {
  const style = { size: 10.5 };
  const sides = left.map((x) => write(x, 90, { ...style, weight: 600 }));
  const tops = top.map((x) => write(x, 90, { ...style, weight: 600 }));
  const blocks = inner.map((row) => row.map((cell) => write(cell, 90, style)));
  const start = Math.max(...sides.map((side) => side.width)) + 6;
  const cellWidth = Math.min(
    64,
    Math.max(
      40,
      ...[...tops, ...blocks.flat()].map((block) => block.width + 10),
    ),
  );
  const above = 16;
  return piece(above + left.length * CELL, (pdf, x, y) => {
    const x0 = x + (width - start - cellWidth * top.length) / 2 + start;
    const y0 = y + above;
    tops.forEach((block, i) => {
      draw(pdf, block, x0 + (i + 0.5) * cellWidth, y, "center");
    });
    const middleOf = (block: Block, row: number) =>
      y0 + (row + 0.5) * CELL - block.height / 2;
    sides.forEach((block, i) => {
      draw(pdf, block, x0 - 6, middleOf(block, i), "right");
    });
    blocks.forEach((row, i) => {
      row.forEach((block, j) => {
        const cellX = x0 + j * cellWidth;
        pdf.frame(cellX, y0 + i * CELL, cellWidth, CELL);
        draw(pdf, block, cellX + cellWidth / 2, middleOf(block, i), "center");
      });
    });
  });
};

const idea = (
  { title: name, text, box, math, after }: LessonIdea,
  width: number,
) =>
  stack([
    title(name, width),
    ...text.map((line) => textPiece(line, width, { gap: 6 })),
    ...(box ? [areaBox(box, width)] : []),
    ...(math
      ? [
          onPale(
            stack(math.map((line) => centered(line, width, 12))),
            width,
            7,
            6,
          ),
        ]
      : []),
    ...(after ?? []).map((line) => textPiece(line, width, { gap: 6 })),
  ]);

const TILE = 14;

/** The digits of the answer so far. The new ones are dark. */
const tiles = (soFar: string) => {
  const list = parseSoFar(soFar).map(({ text, isNew }) => {
    const block = text
      ? write(fromNotation(text), 60, { size: 9, weight: 600 })
      : null;
    return { block, isNew, width: Math.max(TILE - 1, (block?.width ?? 0) + 5) };
  });
  const height = Math.max(
    TILE,
    ...list.map(({ block }) => (block ? block.height + 3 : 0)),
  );
  const width = list.reduce((sum, tile) => sum + tile.width + 2, -2);
  return {
    height,
    width,
    draw: (pdf: Pdf, right: number, y: number) => {
      let x = right - width;
      for (const { block, isNew, width: own } of list) {
        if (isNew) pdf.shade(x, y, own, height, 0.25);
        else pdf.frame(x, y, own, height, 0.4);
        if (block)
          draw(
            pdf,
            block,
            x + own / 2,
            y + (height - block.height) / 2 + 0.8,
            "center",
            isNew ? 1 : 0,
          );
        x += own + 2;
      }
    },
  };
};

const ARC_SIZE = 12.5;

/** The problem with arcs between the digits, or parts, that a step multiplies. */
const arcProblem = (problem: string, pairs: [number[], number[]][]) => {
  const box = layoutProblem(problem);
  if (!box) return null;
  const digits = box.shapes.filter(({ char }) => char && /\d/.test(char));
  const used = pairs.flat(2).map((index) => digits[index]);
  const middle = (part: number[]) => {
    const [first, last] = [digits[part[0]], digits[part[part.length - 1]]];
    return ((first.x + last.x + last.width) / 2) * ARC_SIZE;
  };
  const [above, below] = [1.35 * ARC_SIZE, 0.62 * ARC_SIZE];
  return {
    width: box.width * ARC_SIZE,
    height: above + below,
    draw: (pdf: Pdf, right: number, y: number) => {
      const x = right - box.width * ARC_SIZE;
      const others = box.shapes.filter((shape) => !used.includes(shape));
      pdf.box({ ...box, shapes: others }, x, y + above, ARC_SIZE, 0.6);
      pdf.box({ ...box, shapes: used }, x, y + above, ARC_SIZE);
      pairs.forEach(([from, to], i) => {
        // The second arc goes below, so that they don't cross.
        const start = above + (i ? 0.13 : -0.78) * ARC_SIZE;
        const bend = start + (i ? 0.65 : -0.8) * ARC_SIZE;
        const [a, b] = [middle(from), middle(to)];
        pdf.path(
          `M${a.toString()} ${start.toString()}Q${((a + b) / 2).toString()} ${bend.toString()} ${b.toString()} ${start.toString()}`,
          { x, y, scale: 1 },
          { stroke: 0.3, width: 1 },
        );
      });
    },
  };
};

const BADGE = 15;
/** Where the words of a step start. */
const INDENT = 24;

const badge = (pdf: Pdf, number: number, x: number, middle: number) => {
  const outline = rectPath(0, 0, BADGE, BADGE, BADGE / 2);
  const at = { x, y: middle - BADGE / 2, scale: 1 };
  pdf.path(outline, at, { fill: 0.2 });
  const block = write(number.toString(), BADGE, { size: 9, weight: 700 });
  const top = middle + 3.2 - block.baseline;
  draw(pdf, block, x + BADGE / 2, top, "center", 1);
};

/** A step: its number, its words, what to write, and what that does to the answer. */
const stepPiece = (
  step: LessonStep,
  number: number,
  problem: string,
  width: number,
) => {
  const pairs = pairsOf(step);
  const asides = [
    ...(pairs ? [arcProblem(problem, pairs)] : []),
    ...(step.soFar ? [tiles(step.soFar)] : []),
  ].filter((x) => x !== null);
  const wordsWidth = (width - INDENT) * 0.5;
  const mathX = step.do ? INDENT + wordsWidth + 16 : INDENT;
  const asideWidth = Math.max(0, ...asides.map((x) => x.width + 12));
  const words = step.do ? write(step.do, wordsWidth) : null;
  const math = step.math.length
    ? write(
        step.math.map((line) => [line]),
        width - mathX - asideWidth,
        { size: 10.5 },
      )
    : null;
  const asideHeight = asides.reduce((sum, x) => sum + x.height + 3, -3);
  // Words and math share their first baseline.
  const texts = [words, math].filter((x) => x !== null);
  const first = Math.max(11, ...texts.map((x) => x.lines[0].baseline));
  const inner = Math.max(
    BADGE,
    asideHeight,
    ...texts.map((x) => first - x.lines[0].baseline + x.height + 1),
  );
  const pad = 5;
  return piece(
    inner + 2 * pad,
    (pdf, x, y) => {
      const baseline = y + pad + first;
      badge(pdf, number, x, baseline - 3.6);
      if (words)
        draw(pdf, words, x + INDENT, baseline - words.lines[0].baseline);
      if (math) draw(pdf, math, x + mathX, baseline - math.lines[0].baseline);
      let top = y + pad;
      for (const aside of asides) {
        aside.draw(pdf, x + width, top);
        top += aside.height + 3;
      }
    },
    { gap: 0, keep: true },
  );
};

const answerItems = (answer: string): Item[][] => [
  ["Answer:", { text: answer, weight: 700 }],
];

/** The example that has every step in words. */
const worked = (example: WorkedProblem, width: number): Piece[] => {
  const { problem, given, steps, answer } = example;
  const lines = steps.map((step, i) => stepPiece(step, i + 1, problem, width));
  const result = write(answerItems(answer), width, { size: 11 });
  return [
    textPiece("Example", width, { size: 9, gray: SOFT, gap: 3, keep: true }),
    textPiece(problem, width, { size: 13, weight: 600, gap: 5, keep: true }),
    ...(given ? [textPiece(given, width, { gap: 5, keep: true })] : []),
    ...rows(lines, width).map((x) => ({ ...x, gap: 0, keep: true })),
    piece(
      result.height + 7,
      (pdf, x, y) => {
        pdf.shade(x, y, width, 0.5, HAIR);
        const mathX = INDENT + (width - INDENT) * 0.5 + 16;
        const left = steps.some((step) => step.do) ? mathX : INDENT;
        draw(pdf, result, x + left, y + 7);
      },
      { gap: 16 },
    ),
  ];
};

/** Another problem of the same kind, whose steps are the same. */
const shortExample = (
  { when, problem, given, steps, answer }: WorkedProblem & { when: string },
  width: number,
) => {
  const indent = 13;
  const lines = steps.map((step, i) => {
    const number = write((i + 1).toString(), indent, {
      size: 8.5,
      weight: 600,
    });
    const text = [
      ...(step.do ? [[step.do]] : []),
      ...step.math.map((x) => [x]),
    ];
    const block = write(text, width - indent, { size: 9.5 });
    return piece(
      block.height,
      (pdf, x, y) => {
        const top = y + block.lines[0].baseline - number.baseline;
        draw(pdf, number, x, top, "left", 0.45);
        draw(pdf, block, x + indent, y);
      },
      { gap: 4 },
    );
  });
  const result = write(answerItems(answer), width - indent, { size: 9.5 });
  return stack([
    textPiece(when, width, { size: 9, gray: SOFT, gap: 2 }),
    textPiece(problem, width, { size: 10.5, weight: 600, gap: 5 }),
    ...(given ? [textPiece(given, width, { size: 9.5, gap: 4 })] : []),
    ...lines,
    piece(result.height, (pdf, x, y) => {
      draw(pdf, result, x + indent, y);
    }),
  ]);
};

const bullets = (lines: string[], width: number) =>
  lines.map((line) => {
    const block = write(line, width - 11);
    return piece(
      block.height,
      (pdf, x, y) => {
        const dot = y + block.lines[0].baseline - 0.28 * TEXT;
        pdf.path(
          rectPath(0, 0, 3.4, 3.4, 1.7),
          { x: x + 1, y: dot - 1.7, scale: 1 },
          { fill: 0 },
        );
        draw(pdf, block, x + 11, y);
      },
      { gap: 3 },
    );
  });

const table = (
  { title: name, rows: list }: NonNullable<LessonSection["table"]>,
  width: number,
) => {
  const size = 9.5;
  const [first, second] = ([400, 600] as const).map((weight, i) =>
    Math.max(...list.map((row) => write(row[i], 9999, { size, weight }).width)),
  );
  const widest = first + 14 + second;
  const columns = [4, 3, 2].find((n) => columnWidth(width, n) > widest) ?? 1;
  const own = columnWidth(width, columns);
  const fits = own > widest;
  // The second part stands close to the first, so that the eye finds it.
  const middle = (fits ? first : Math.min(first, own * 0.6)) + 14;
  // One below another in each column, as on the screen.
  const height = Math.ceil(list.length / columns);
  const lines = Array.from({ length: height }, (_, i) =>
    beside(
      list
        .filter((_, j) => j % height === i)
        .map(([when, value], j) => {
          const a = write(when, middle - 13, { size });
          const b = write(value, own - middle, { size, weight: 600 });
          const tallest = Math.max(a.height, b.height) + 7;
          return {
            x: j * (own + COLUMN_GAP),
            piece: piece(tallest, (pdf, x, y) => {
              draw(pdf, a, x, y + (tallest - a.height) / 2);
              draw(pdf, b, x + middle, y + (tallest - b.height) / 2);
              if (i < height - 1) pdf.shade(x, y + tallest, own, 0.5, HAIR);
            }),
          };
        }),
      { gap: 0 },
    ),
  );
  return titled(name, lines, width);
};

const LONG_PROBLEM = 15;

interface Part {
  main: Piece[];
  /** Can go on the next page, where the heading says what they belong to. */
  more: Piece[];
  heading: (isApart: boolean) => Piece;
}

const readSection = (section: LessonSection, width: number): Part => {
  const { label, learn, useWhen, chart, steps, examples, tip, why } = section;
  const chartRows = chart ? CHARTS[chart]?.(width) : undefined;
  // With ideas and no steps, it only repeats the ideas.
  const reasons = why && !(learn && !steps.length) ? why : undefined;
  const half = (name: string, lines: string[]) => (own: number) =>
    stack([
      title(name, own),
      ...lines.map((line) => textPiece(line, own, { gap: 4 })),
    ]);
  const notes = [
    ...(tip ? [half("Tip", [tip])] : []),
    ...(reasons ? [half("Why It Works", reasons)] : []),
  ];
  const isLong = examples?.some(({ problem, steps: own }) =>
    [problem, ...own.flatMap(({ math }) => math)].some(
      (text) => mathWidth(text) > LONG_PROBLEM,
    ),
  );
  const columns = examples?.length === 3 && !isLong ? 3 : 2;
  const main = [
    ...(label ? [sectionName(label, width)] : []),
    ...lead(section, width),
    ...(useWhen
      ? [
          {
            ...stack([title("Use It When", width), ...bullets(useWhen, width)]),
            gap: 14,
            keep: true,
          },
        ]
      : []),
    ...(learn ? grid(learn, learn.length > 1 ? 2 : 1, width, idea, 16) : []),
    ...(chartRows ?? []),
    ...(steps.length ? worked(section, width) : []),
    ...(section.table ? [{ ...table(section.table, width), gap: 16 }] : []),
    ...(notes.length
      ? grid(notes, notes.length, width, (make, own) => make(own), 16)
      : []),
  ];
  return {
    main,
    more: examples ? grid(examples, columns, width, shortExample, 16) : [],
    heading: (isApart) => ({
      ...title(
        isApart && label ? `More Examples: ${label}` : "More Examples",
        width,
      ),
      gap: 7,
    }),
  };
};

/** A page can say something new that paper can't show yet. The rest is still worth printing. */
const readSafely = (section: LessonSection, width: number): Part[] => {
  try {
    return [readSection(section, width)];
  } catch (error) {
    console.error(`can't print ${section.label ?? "a section"}`, error);
    return [];
  }
};

const sectionName = (label: string, width: number) =>
  textPiece(label, width, { size: 14, weight: 700, gap: 7, keep: true });

const BETWEEN_SECTIONS = 10;

/** Where each piece goes. Everything of a part up to its worked example stays on one page if it can. */
const paginate = (parts: Part[], first: number, others: number) => {
  const pages: { piece: Piece; y: number }[][] = [[]];
  let room = first;
  let y = 0;
  const isEmpty = () => !pages[pages.length - 1].length;
  const nextPage = () => {
    pages.push([]);
    room = others;
    y = 0;
  };
  const fits = (pieces: Piece[]) => y + heightOf(pieces) <= room;
  const place = (pieces: Piece[]) => {
    for (const one of pieces) {
      pages[pages.length - 1].push({ piece: one, y });
      y += one.height + one.gap;
    }
  };
  for (const { main, more, heading } of parts) {
    if (!isEmpty()) y += BETWEEN_SECTIONS;
    if (!fits(main) && !isEmpty() && heightOf(main) <= others) nextPage();
    if (fits(main)) place(main);
    else {
      // Too long for any page, so it breaks between groups that belong together.
      const groups: Piece[][] = [[]];
      main.forEach((one, i) => {
        if (i && !main[i - 1].keep) groups.push([]);
        groups[groups.length - 1].push(one);
      });
      for (const group of groups) {
        if (!isEmpty() && !fits(group)) nextPage();
        place(group);
      }
    }
    more.forEach((row, i) => {
      const own = i ? [row] : [heading(false), row];
      if (fits(own) || isEmpty()) {
        place(own);
        return;
      }
      nextPage();
      place([heading(true), row]);
    });
  }
  return pages;
};

/** From large print to the smallest that is still easy to read. */
const SCALES = [1.12, 1.06, 1, 0.96, 0.92];
const CODE_SIZE = 46;
/** Where pages end, with some room above the footer. */
const LAST = BOTTOM - 11;
/** Where a topic that needs more pages goes on, below its name. */
const GO_ON = NEXT_TOP + 24;

type Topic = Pick<Trick, "name" | "category_name" | "title" | "lesson">;

const drawTopic = (pdf: Pdf, trick: Topic) => {
  const { title: topic, lesson } = trick;
  const right = MARGIN + WIDTH;
  const headWidth = WIDTH - 130;
  const name = write(topic, headWidth, { size: 21, weight: 700 });
  const about = write(lesson.idea, headWidth, { size: 11 });
  const top = Math.max(NEXT_TOP + name.height + 6 + about.height, 96) + 16;

  const plans = SCALES.map((scale) => ({
    scale,
    pages: paginate(
      lesson.sections.flatMap((section) => readSafely(section, WIDTH / scale)),
      (LAST - top) / scale,
      (LAST - GO_ON) / scale,
    ),
  }));
  const least = Math.min(...plans.map(({ pages }) => pages.length));
  const plan = plans.find(({ pages }) => pages.length === least) ?? plans[0];

  plan.pages.forEach((pieces, page) => {
    pdf.addPage();
    if (page) {
      const again = write(topic, WIDTH, { size: 9.5, weight: 600 });
      draw(pdf, again, MARGIN, NEXT_TOP - 4, "left", SOFT);
    } else {
      draw(pdf, name, MARGIN, NEXT_TOP - 2);
      draw(pdf, about, MARGIN, NEXT_TOP + name.height + 4);
      drawBrand(pdf, right, NEXT_TOP - 4);
      drawCode(pdf, trickPath(trick), right, NEXT_TOP + 18, CODE_SIZE);
      const online = write([["Practice"], ["it online"]], 60, { size: 8.5 });
      const left = right - CODE_SIZE - 7;
      draw(pdf, online, left, NEXT_TOP + 18, "right", SOFT);
    }
    const start = page ? GO_ON : top;
    pdf.scaled(plan.scale, () => {
      for (const { piece: one, y } of pieces)
        one.draw(pdf, MARGIN / plan.scale, start / plan.scale + y);
    });
  });
};

export const drawExplanations = (pdf: Pdf, print: Printed, topics: Topic[]) => {
  const first = pdf.count;
  for (const topic of topics) drawTopic(pdf, topic);
  if (pdf.count === first) pdf.addPage();
  const pages = pdf.count - first;
  for (let page = 1; page <= pages; page++) {
    pdf.goTo(first + page - 1);
    footer(pdf, print, { part: "explanations", page, pages, font: SANS });
  }
};
