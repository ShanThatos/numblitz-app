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
  parseSoFar,
  trickPath,
  WorkedProblem,
} from "~/lib/trickPage";
import {
  BOTTOM,
  drawCode,
  footer,
  heading,
  MARGIN,
  NEXT_TOP,
  Printed,
  WIDTH,
} from "./page";
import { Pdf } from "./pdf";
import { paperPicture } from "./pictures";
import { Block, draw, typeset } from "./typeset";

import type { Trick } from "~/api/tricks";

// The explanations of topics, as on their pages, in two columns. Everything is made of pieces, which
// never break in two, and which flow from column to column.

const COLUMN_GAP = 26;
const COLUMN = (WIDTH - COLUMN_GAP) / 2;
const TEXT = 10.5;
const PALE = 0.93;
const LINE = 0.4;
/** Where columns end, with some room above the footer. */
const LAST = BOTTOM - 8;
const PAGE = LAST - NEXT_TOP;

interface Piece {
  height: number;
  /** Room below it, unless its column ends there. */
  gap: number;
  /** Whether the next piece must be in the same column. */
  keep?: boolean;
  draw: (pdf: Pdf, x: number, y: number) => void;
}

const piece = (
  height: number,
  drawIt: Piece["draw"],
  { gap = 8, keep = false } = {},
): Piece => ({ height, gap, keep, draw: drawIt });

const textPiece = (
  text: string,
  {
    size = TEXT,
    weight = 400,
    align = "left",
    ...rest
  }: {
    size?: number;
    weight?: 400 | 600 | 700;
    align?: "left" | "center";
    gap?: number;
    keep?: boolean;
  } = {},
) => {
  const block = typeset(text, { size, width: COLUMN, weight });
  return piece(
    block.height,
    (pdf, x, y) => {
      draw(pdf, block, align === "center" ? x + COLUMN / 2 : x, y, align);
    },
    rest,
  );
};

/** Small headings, such as "Tip". */
const title = (text: string) =>
  textPiece(text, { size: 11.5, weight: 700, gap: 4, keep: true });

/** Pieces, one below another, that stay together, with room around them. */
const stack = (pieces: Piece[], { inset = 0, gap = 8 } = {}) => {
  const height = pieces.reduce(
    (sum, x, i) => sum + x.height + (i < pieces.length - 1 ? x.gap : 0),
    2 * inset,
  );
  return piece(
    height,
    (pdf, x, y) => {
      let top = y + inset;
      for (const part of pieces) {
        part.draw(pdf, x, top);
        top += part.height + part.gap;
      }
    },
    { gap },
  );
};

const onPale = (inner: Piece): Piece => ({
  ...inner,
  draw: (pdf, x, y) => {
    pdf.shade(x, y, COLUMN, inner.height, PALE);
    inner.draw(pdf, x, y);
  },
});

/** The largest size, up to `most`, at which a formula stays on one line. */
const fitting = (text: string, width: number, most: number, least = 8) => {
  let size = most;
  while (size > least && typeset(text, { size, width: 9999 }).width > width)
    size -= 0.5;
  return size;
};

const centered = (text: string, most: number, gap = 5) =>
  textPiece(text, {
    size: fitting(text, COLUMN - 16, most, 10),
    align: "center",
    gap,
  });

/** Cells beside each other, each with its middle in its share of the width. */
const cells = (
  texts: string[],
  {
    size = TEXT,
    weights = [],
    shares = texts.map(() => 1),
    height = 0,
    gap = 0,
  }: {
    size?: number;
    weights?: (400 | 700)[];
    shares?: number[];
    height?: number;
    gap?: number;
  } = {},
) => {
  const all = shares.reduce((sum, share) => sum + share, 0);
  const widths = shares.map((share) => (COLUMN * share) / all);
  const blocks = texts.map((text, i) =>
    text
      ? typeset(text, {
          size: fitting(text, widths[i] - 6, size),
          width: widths[i] - 4,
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
        if (block)
          draw(
            pdf,
            block,
            left + widths[i] / 2,
            y + (tallest - block.height) / 2,
            "center",
          );
        left += widths[i];
      });
    },
    { gap },
  );
};

/** Rows with a thin line between them. */
const rows = (list: Piece[]): Piece[] =>
  list.map((row, i) =>
    piece(
      row.height,
      (pdf, x, y) => {
        row.draw(pdf, x, y);
        if (i < list.length - 1) pdf.line(x, y + row.height, COLUMN, LINE);
      },
      { gap: i < list.length - 1 ? 0 : 10, keep: !i || i === list.length - 2 },
    ),
  );

const grid = (list: [string, string][], columns: number) =>
  Array.from({ length: Math.ceil(list.length / columns) }, (_, i) => {
    const row = list.slice(i * columns, (i + 1) * columns);
    const filled = Array.from({ length: columns }, (_, j) => row.at(j));
    return cells(
      filled.map((x) =>
        x ? `${fromNotation(x[0])} = **${fromNotation(x[1])}**` : "",
      ),
      { size: 10, height: 15 },
    );
  });

const CHARTS: Partial<Record<string, () => Piece[]>> = {
  squares: () => rows(grid(SQUARES, 3)),
  cubes: () => [
    title("Cubes"),
    ...rows(grid(CUBES, 3)),
    title("Powers of 2"),
    ...rows(grid(POWERS_OF_2, 3)),
  ],
  primes: () =>
    rows(
      PRIMES.map(({ ten, primes }) =>
        cells([ten, ...[0, 1, 2, 3].map((i) => primes.at(i) ?? "")], {
          size: 11,
          weights: [400, 700, 700, 700, 700],
        }),
      ),
    ),
  roman: () => [
    ...rows(grid(ROMAN, 4)),
    title("Fours and nines"),
    ...rows(grid(FOURS_AND_NINES, 3)),
  ],
  div: () => {
    const list = DIVISIBILITY.map(([divisor, rule, remainder]) => {
      const number = typeset(divisor.toString(), {
        size: 12,
        width: 20,
        weight: 700,
      });
      const block = typeset(remainder ? `${rule} *` : rule, {
        size: 10,
        width: COLUMN - 28,
      });
      return piece(block.height + 6, (pdf, x, y) => {
        const baseline = y + 3 + block.lines[0].baseline;
        draw(pdf, number, x + 10, baseline - number.baseline, "center");
        draw(pdf, block, x + 26, y + 3);
      });
    });
    return [
      ...rows(list),
      textPiece("* This rule also finds the remainder.", { size: 9.5 }),
    ];
  },
  count: () => [
    textPiece("Here are the same numbers in three bases.", { keep: true }),
    ...rows(
      COUNTING.map((row, i) =>
        cells(row, i ? { size: 11 } : { weights: [700, 700, 700] }),
      ),
    ),
  ],
  fdp: () =>
    DECIMAL_FAMILIES.flatMap(({ name, fractions }) => [
      title(name),
      ...rows(
        fractions.map(([top, bottom]) =>
          cells(
            [
              `{${top.toString()}/${bottom.toString()}}`,
              decimalOf(top, bottom),
              percentOf(top, bottom),
            ].map((x) => fromNotation(x)),
            { weights: [700, 400, 400], size: 11 },
          ),
        ),
      ),
    ]),
};

/** One below each digit that turns into another. */
const arrows = (count: number) =>
  piece(
    13,
    (pdf, x, y) => {
      for (let i = 0; i < count; i++)
        pdf.path(
          "M0 0L0 11M-3.5 7.5L0 11L3.5 7.5",
          { x: x + ((i + 0.5) * COLUMN) / count, y, scale: 1 },
          { stroke: 0, width: 1 },
        );
    },
    { gap: 1 },
  );

/** What the trick looks like at a glance. */
const lead = (section: LessonSection): Piece[] => {
  const { formula, parts, letters, groups, picture, caption, rightToLeft } =
    section;
  const inside: Piece[] = [
    ...(formula ?? []).map((line) => centered(line, 15)),
    ...(parts
      ? [
          cells(
            parts.map(([name]) => name),
            {
              size: 9.5,
              shares: parts.map(([name, math]) =>
                Math.max(mathWidth(name), mathWidth(math), 2),
              ),
              gap: 0,
            },
          ),
          cells(
            parts.map(([, math]) => math),
            {
              size: 11.5,
              shares: parts.map(([name, math]) =>
                Math.max(mathWidth(name), mathWidth(math), 2),
              ),
              gap: 4,
            },
          ),
        ]
      : []),
    ...(letters ?? []).map((letter) => centered(letter, 10, 2)),
  ];
  const framed = inside.length
    ? [onPale(stack(inside, { inset: 8, gap: 10 }))]
    : [];
  const drawing = picture ? paperPicture(picture) : null;
  const scale = drawing ? Math.min(0.62, COLUMN / drawing.width) : 1;
  const words = [
    ...(drawing?.caption ? [fromNotation(drawing.caption)] : []),
    ...(caption ? [caption] : []),
  ].map((line) => centered(line, TEXT));
  const pieces = [
    ...framed,
    ...(groups
      ? [
          stack(
            [
              cells(
                groups.map(([from]) => from),
                { size: 13 },
              ),
              arrows(groups.length),
              cells(
                groups.map(([, to]) => to),
                { size: 13, weights: groups.map(() => 700 as const) },
              ),
            ],
            { gap: 10 },
          ),
        ]
      : []),
    ...(drawing || words.length
      ? [
          stack(
            [
              ...(drawing
                ? [
                    piece(drawing.height * scale, (pdf, x, y) => {
                      const left = x + (COLUMN - drawing.width * scale) / 2;
                      drawing.draw(pdf, left, y, scale);
                    }),
                  ]
                : []),
              ...words,
            ],
            { gap: 10 },
          ),
        ]
      : []),
    ...(rightToLeft
      ? [textPiece("Write the answer from right to left.", { gap: 10 })]
      : []),
  ];
  // It belongs to what comes next, such as the steps.
  return pieces.map((x) => ({ ...x, keep: true }));
};

const CELL = 24;

/** A rectangle cut into pieces, each its row times its column. */
const areaBox = ({
  top,
  left,
  cells: inner,
}: NonNullable<LessonIdea["box"]>) => {
  const style = { size: 11, width: 90 };
  const sides = left.map((side) => typeset(side, { ...style, weight: 600 }));
  const tops = top.map((side) => typeset(side, { ...style, weight: 600 }));
  const blocks = inner.map((row) => row.map((cell) => typeset(cell, style)));
  const start = Math.max(...sides.map(({ width }) => width)) + 6;
  const width = Math.min(
    64,
    Math.max(
      40,
      ...[...tops, ...blocks.flat()].map((block) => block.width + 10),
    ),
  );
  const above = 16;
  return piece(above + left.length * CELL, (pdf, x, y) => {
    const x0 = x + (COLUMN - start - width * top.length) / 2 + start;
    const y0 = y + above;
    tops.forEach((block, i) => {
      draw(pdf, block, x0 + (i + 0.5) * width, y, "center");
    });
    const middleOf = (block: Block, row: number) =>
      y0 + (row + 0.5) * CELL - block.height / 2;
    sides.forEach((block, i) => {
      draw(pdf, block, x0 - 6, middleOf(block, i), "right");
    });
    blocks.forEach((row, i) => {
      row.forEach((block, j) => {
        const cellX = x0 + j * width;
        pdf.frame(cellX, y0 + i * CELL, width, CELL);
        draw(pdf, block, cellX + width / 2, middleOf(block, i), "center");
      });
    });
  });
};

/** With more room below the last piece than between them. */
const endWith = (pieces: Piece[], gap: number) =>
  pieces.map((x, i) => (i < pieces.length - 1 ? x : { ...x, gap }));

const idea = ({ title: name, text, box, math, after }: LessonIdea) =>
  endWith(
    [
      title(name),
      ...text.map((line, i) =>
        textPiece(line, {
          gap: 5,
          keep: i === text.length - 1 && Boolean(box ?? math),
        }),
      ),
      ...(box ? [areaBox(box)] : []),
      ...(math
        ? [
            onPale(
              stack(
                math.map((line) => centered(line, 12.5)),
                { inset: 7 },
              ),
            ),
          ]
        : []),
      ...(after ?? []).map((line) => textPiece(line, { gap: 5 })),
    ],
    11,
  );

const INDENT = 17;
const TILE = 14;

/** The digits of the answer so far. The new ones are dark. */
const tiles = (soFar: string) => {
  const list = parseSoFar(soFar).map(({ text, isNew }) => {
    const block = text
      ? typeset(fromNotation(text), { size: 9.5, width: 60, weight: 700 })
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
            y + (height - block.height) / 2,
            "center",
            isNew ? 1 : 0,
          );
        x += own + 2;
      }
    },
  };
};

const ARC_SIZE = 12.5;

/** The problem with arcs between the digits that a step multiplies. */
const arcProblem = (problem: string, arcs: [number, number][]) => {
  const box = layoutProblem(problem);
  if (!box) return null;
  const digits = box.shapes.filter(({ char }) => char && /\d/.test(char));
  const used = arcs.flat().map((index) => digits[index]);
  const middle = (index: number) =>
    (digits[index].x + digits[index].width / 2) * ARC_SIZE;
  const [above, below] = [1.35 * ARC_SIZE, 0.62 * ARC_SIZE];
  return {
    width: box.width * ARC_SIZE,
    height: above + below,
    draw: (pdf: Pdf, right: number, y: number) => {
      const x = right - box.width * ARC_SIZE;
      const others = box.shapes.filter((shape) => !used.includes(shape));
      pdf.box({ ...box, shapes: others }, x, y + above, ARC_SIZE, 0.6);
      pdf.box({ ...box, shapes: used }, x, y + above, ARC_SIZE);
      arcs.forEach(([from, to], i) => {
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

const BETWEEN = 3;
/** A worked problem up to this height is never cut in two. */
const WHOLE = 190;

/** A step: its number, its words, and what it does to the problem. */
const stepPiece = (step: LessonStep, number: number, problem: string) => {
  const label = typeset(`${number.toString()}.`, {
    size: TEXT,
    width: INDENT,
    weight: 700,
  });
  const asides = [
    ...(step.arcs ? [arcProblem(problem, step.arcs)] : []),
    ...(step.soFar ? [tiles(step.soFar)] : []),
  ].filter((x) => x !== null);
  const words = step.do
    ? typeset(step.do, { size: TEXT, width: COLUMN - INDENT })
    : null;
  const asideWidth = Math.max(0, ...asides.map(({ width }) => width + 8));
  const math = step.math.length
    ? typeset(
        step.math.map((line) => [line]),
        { size: TEXT, width: COLUMN - INDENT - asideWidth },
      )
    : null;
  const top = words ? words.height + BETWEEN : 0;
  const asideHeight = asides.reduce((sum, x) => sum + x.height + 3, -3);
  const first = words ?? math;
  return piece(
    Math.max(top + Math.max(math?.height ?? 0, asideHeight), label.height),
    (pdf, x, y) => {
      const baseline = first ? first.lines[0].baseline : label.baseline;
      draw(pdf, label, x, y + baseline - label.baseline);
      if (words) draw(pdf, words, x + INDENT, y);
      if (math) draw(pdf, math, x + INDENT, y + top);
      let asideTop = y + top;
      for (const aside of asides) {
        aside.draw(pdf, x + COLUMN, asideTop);
        asideTop += aside.height + 3;
      }
    },
    { gap: 6, keep: true },
  );
};

/** A worked problem: above a line the problem, then the steps, then the answer. */
const worked = (
  { problem, given, steps, answer }: WorkedProblem,
  label: string,
): Piece[] => {
  const head = stack(
    [
      textPiece(label, { size: 9.5, gap: 2 }),
      textPiece(problem, { size: 12, weight: 600, gap: 3 }),
      ...(given ? [textPiece(given, { size: 10 })] : []),
    ],
    { gap: 7 },
  );
  const result = typeset([["Answer:", { text: answer, weight: 700 }]], {
    size: 11,
    width: COLUMN - INDENT,
    gap: 0,
  });
  const lines = steps.map((step, i) => stepPiece(step, i + 1, problem));
  const isWhole = head.height + heightOf(lines) + result.height < WHOLE;
  return [
    {
      ...head,
      height: head.height + 3,
      keep: true,
      draw: (pdf, x, y) => {
        head.draw(pdf, x, y);
        pdf.line(x, y + head.height + 2, COLUMN, LINE);
      },
    },
    ...lines.map((line, i) => ({
      ...line,
      // A long one can go on in the next column, but not with a lonely first or last step.
      keep: isWhole || !i || i >= steps.length - 2,
    })),
    piece(
      result.height,
      (pdf, x, y) => {
        draw(pdf, result, x + INDENT, y);
      },
      { gap: 14 },
    ),
  ];
};

const bullets = (lines: string[]) =>
  lines.map((line, i) => {
    const block = typeset(line, { size: TEXT, width: COLUMN - 11 });
    return piece(
      block.height,
      (pdf, x, y) => {
        const dot = y + block.lines[0].baseline - 0.24 * TEXT;
        pdf.shade(x + 1.5, dot - 1.6, 3.2, 3.2, 0);
        draw(pdf, block, x + 11, y);
      },
      // The example after them shows when to use it.
      { gap: i < lines.length - 1 ? 3 : 10, keep: true },
    );
  });

const table = ({
  title: name,
  rows: list,
}: NonNullable<LessonSection["table"]>) => {
  const widest = Math.max(...list.map(([a, b]) => mathWidth(a) + mathWidth(b)));
  const columns = widest < 9 ? 2 : 1;
  const halves =
    columns === 1
      ? list.map((row) => [row])
      : Array.from({ length: Math.ceil(list.length / 2) }, (_, i) =>
          list.slice(2 * i, 2 * i + 2),
        );
  return [
    title(name),
    ...rows(
      halves.map((pairs) => {
        const width = COLUMN / columns - (columns > 1 ? 8 : 0);
        const blocks = pairs.map(([when, value]) => ({
          when: typeset(when, { size: 10, width: width * 0.6 }),
          value: typeset(value, { size: 10, width: width * 0.62, weight: 600 }),
        }));
        const height =
          Math.max(
            ...blocks.flatMap(({ when, value }) => [when.height, value.height]),
          ) + 6;
        return piece(height, (pdf, x, y) => {
          blocks.forEach(({ when, value }, i) => {
            const left = x + (i * COLUMN) / columns + (i ? 8 : 0);
            draw(pdf, when, left, y + (height - when.height) / 2);
            draw(
              pdf,
              value,
              left + width,
              y + (height - value.height) / 2,
              "right",
            );
          });
        });
      }),
    ),
  ];
};

const readSection = (section: LessonSection): Piece[] => {
  const { label, learn, useWhen, chart, steps, examples } = section;
  const chartRows = chart ? CHARTS[chart]?.() : undefined;
  return [
    ...(label ? [sectionName(label)] : []),
    ...lead(section),
    ...(learn ?? []).flatMap(idea),
    ...(useWhen ? [title("Use it when"), ...bullets(useWhen)] : []),
    ...(chartRows ?? []),
    ...(steps.length ? worked(section, "Example") : []),
    ...(section.table ? table(section.table) : []),
    ...(section.tip ? [title("Tip"), textPiece(section.tip, { gap: 12 })] : []),
    ...(examples ?? []).flatMap((example) => worked(example, example.when)),
    ...(section.why && !(learn && !steps.length)
      ? [
          title("Why it works"),
          ...section.why.map((line, i, { length }) =>
            textPiece(line, { gap: i < length - 1 ? 3 : 12 }),
          ),
        ]
      : []),
  ];
};

/** A page can say something new that paper can't show yet. The rest is still worth printing. */
const readSafely = (section: LessonSection) => {
  try {
    return readSection(section);
  } catch (error) {
    console.error(`can't print ${section.label ?? "a section"}`, error);
    return [];
  }
};

const sectionName = (label: string) => {
  const block = typeset(label, { size: 13, width: COLUMN - 12, weight: 700 });
  return piece(
    block.height + 7,
    (pdf, x, y) => {
      pdf.shade(x, y, COLUMN, block.height + 7, 0.25);
      draw(pdf, block, x + 6, y + 3.5, "left", 1);
    },
    { gap: 9, keep: true },
  );
};

const heightOf = (pieces: Piece[]) =>
  pieces.reduce(
    (sum, x, i) => sum + x.height + (i < pieces.length - 1 ? x.gap : 0),
    0,
  );

/** Pieces that stay in one column, unless they are too tall for any. */
const groupsOf = (pieces: Piece[]) => {
  const groups: Piece[][] = [[]];
  pieces.forEach((x, i) => {
    const last = groups[groups.length - 1];
    const follows = i > 0 && pieces[i - 1].keep;
    if (last.length && (!follows || heightOf([...last, x]) > PAGE))
      groups.push([x]);
    else last.push(x);
  });
  return groups;
};

/** Fills columns of these heights, in order. Null if there are too few. */
const fill = (groups: Piece[][], heights: number[]) => {
  const columns: Piece[][] = [[]];
  for (const group of groups) {
    const last = columns[columns.length - 1];
    const isFull =
      last.length > 0 &&
      heightOf([...last, ...group]) > heights[columns.length - 1];
    if (isFull) columns.push([...group]);
    else last.push(...group);
  }
  return columns.length <= heights.length ? columns : null;
};

/** As few pages as possible, the last with two columns of about the same height. */
const arrange = (groups: Piece[][], room: number) => {
  const heights = [room, room];
  while (!fill(groups, heights)) heights.push(PAGE, PAGE);
  const last = heights[heights.length - 1];
  let low = last;
  while (low > 40) {
    const lower = [...heights.slice(0, -2), low - 6, low - 6];
    const columns = fill(groups, lower);
    // A piece that is taller than its column would stick out.
    if (!columns || columns.some((x, i) => heightOf(x) > lower[i] + 1)) break;
    low -= 6;
  }
  return fill(groups, [...heights.slice(0, -2), low, low]) ?? [];
};

const CODE_SIZE = 42;
/** A topic doesn't start with less room than this on a page. */
const LEAST_ROOM = 230;

/** Each topic as its page teaches it. A code beside its name opens the page on a phone. */
export const drawExplanations = (
  pdf: Pdf,
  print: Printed,
  topics: Pick<Trick, "name" | "category_name" | "title" | "lesson">[],
) => {
  const first = pdf.count;
  let y = Infinity;
  const addPage = () => {
    pdf.addPage();
    y = NEXT_TOP;
  };
  addPage();
  heading(pdf, print, "Explanations", "How to solve the problems of the quiz");
  y = 92;
  topics.forEach((trick, i) => {
    const { title: topic, lesson } = trick;
    const width = WIDTH - CODE_SIZE - 70;
    const titleBlock = typeset(topic, { size: 17, width, weight: 700 });
    const ideaBlock = typeset(lesson.idea, { size: 11, width });
    const head = Math.max(titleBlock.height + 4 + ideaBlock.height, CODE_SIZE);
    const groups = groupsOf(lesson.sections.flatMap(readSafely));
    const least = Math.max(LEAST_ROOM, ...groups.slice(0, 1).map(heightOf));
    if (i && LAST - y - head - 28 < least) addPage();
    else if (i) {
      pdf.line(MARGIN, y, WIDTH, 1.2);
      y += 14;
    }
    draw(pdf, titleBlock, MARGIN, y);
    draw(pdf, ideaBlock, MARGIN, y + titleBlock.height + 4);
    const right = MARGIN + WIDTH;
    drawCode(pdf, trickPath(trick), right, y, CODE_SIZE);
    y += head + 14;

    const columns = arrange(groups, LAST - y);
    let end = y;
    columns.forEach((pieces, column) => {
      if (column && column % 2 === 0) {
        addPage();
        end = y;
      }
      const x = MARGIN + (column % 2) * (COLUMN + COLUMN_GAP);
      let top = y;
      for (const part of pieces) {
        part.draw(pdf, x, top);
        top += part.height + part.gap;
      }
      end = Math.max(end, y + heightOf(pieces));
    });
    y = end + 18;
  });
  const pages = pdf.count - first;
  for (let page = 1; page <= pages; page++) {
    pdf.goTo(first + page - 1);
    footer(pdf, print, { part: "explanations", page, pages });
  }
};
