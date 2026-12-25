import { PrintedTest, testCode } from "~/api/prints";
import { parseTex } from "~/lib/latex/parse";
import { estimateRange, LEVELS } from "~/lib/tournament";
import { LessonStep } from "~/lib/trickPage";
import { PAGE, Pdf } from "./pdf";
import { Block, draw, Item, typeset } from "./typeset";

type Question = PrintedTest["questions"][number];

const MARGIN = 38;
const WIDTH = PAGE.width - 2 * MARGIN;
const BOTTOM = PAGE.height - 34;
const COLUMN_GAP = 22;
/** The columns on both sides of a sheet. */
const SHEET = 4;
const COLUMN = (WIDTH - COLUMN_GAP) / 2;

const TEXT = 11.5;
/** For a test with so many long questions that it needs more than one sheet. */
const SMALLER_TEXTS = [11, 10.5, 10];
const SMALL = 8.5;
const NUMBER = 21;
const BLANK = 72;
const BLANK_GAP = 8;
/** Room to write on the blank. */
const WRITING = 17;
/** So that rows look equally far apart, whether they have one line or more. */
const ROW_TOP = 5;
const LEAST_GAP = 3;
const MOST_GAP = 18;

const LETTERS = "ABCDEFG";
const FORMS: Partial<Record<Question["format"], string>> = {
  decimal: "(decimal)",
  fraction: "(fraction)",
  mixed: "(mixed number)",
  multiplechoice: "(letter)",
};

/**
 * What stands at the blank: what the answer counts and how to write it. On
 * paper only one way to write an answer is right, so that a key can have it.
 */
export const blankLabels = ({ format, units }: Question) => {
  // Signs such as % follow the blank. Words go below it.
  const isSign = /^[%°]$/.test(units);
  const form = FORMS[format] ?? "";
  return {
    before: format === "money" ? "$" : "",
    after: isSign ? units : "",
    below: [...new Set([isSign ? "" : units, form])].filter(Boolean),
  };
};

/** "25 × 36" becomes "25 × 36 =", but a question in words or an equation stays. */
export const withEquals = (question: string) => {
  const formula = /^\$([^$]*)\$$/.exec(question.trim())?.[1];
  if (formula === undefined) return question;
  const hasRelation = parseTex(formula)?.some(
    (node) => node.type === "symbol" && node.kind === "rel",
  );
  return hasRelation ? question : `$${formula} =$`;
};

/** Contests put a star at each estimate. */
export const numberOf = ({ exact }: Question, i: number) =>
  `${exact === undefined ? "" : "*"}${(i + 1).toString()}.`;

const questionLines = ({ question, choices }: Question) => [
  [withEquals(question)],
  ...(choices
    ? [choices.map((choice, i) => `**(${LETTERS[i]})** ${choice}`)]
    : []),
];

/** The answer as the key shows it. */
export const keyAnswer = ({ answer, format, exact }: Question) => {
  if (exact !== undefined) {
    const [low, high] = estimateRange(exact);
    return `${low.toString()} to ${high.toString()}`;
  }
  return format === "money" ? `\\$${answer}` : answer;
};

interface Row {
  number: Block;
  text: Block;
  below: Block | null;
  labels: ReturnType<typeof blankLabels>;
  /** Of the text's top, from the top of the row. */
  textTop: number;
  /** Of the line to write on, which is level with the end of the question. */
  baseline: number;
  height: number;
}

const readRow = (question: Question, i: number, size: number): Row => {
  const text = typeset(questionLines(question), {
    size,
    width: COLUMN - NUMBER - BLANK - BLANK_GAP,
  });
  const labels = blankLabels(question);
  const below = labels.below.length
    ? typeset([labels.below], { size: SMALL, width: BLANK })
    : null;
  const textTop = Math.max(ROW_TOP, WRITING - text.baseline);
  const baseline = textTop + text.baseline;
  return {
    number: typeset(numberOf(question, i), {
      size,
      width: NUMBER,
      weight: 600,
    }),
    text,
    below,
    labels,
    textTop,
    baseline,
    height: Math.max(
      textTop + text.height,
      baseline + 4 + (below ? below.height : 0),
    ),
  };
};

/** How many rows each column gets, or null if they don't all fit. */
const fill = (rows: Row[], columns: number[], gap: number) => {
  const counts = columns.map(() => 0);
  let column = 0;
  let used = 0;
  for (const { height } of rows) {
    while (counts[column] && used + height > columns[column]) {
      column++;
      used = 0;
      if (column === columns.length) return null;
    }
    counts[column]++;
    used += height + gap;
  }
  return counts;
};

/** Uses as few pages as possible, and then as much room between rows as fits. */
const arrange = (rows: Row[], top: number, nextTop: number) => {
  const columns: number[] = [];
  for (;;) {
    const height = BOTTOM - (columns.length ? nextTop : top);
    columns.push(height, height);
    if (!fill(rows, columns, LEAST_GAP)) continue;
    let gap = LEAST_GAP;
    while (gap < MOST_GAP && fill(rows, columns, gap + 0.25)) gap += 0.25;
    return { counts: fill(rows, columns, gap) ?? [], gap };
  }
};

const footer = (
  pdf: Pdf,
  test: PrintedTest,
  { part = "", page = 0, pages = 0 } = {},
) => {
  const y = PAGE.height - 28;
  const style = { size: SMALL, width: WIDTH };
  const name = `${LEVELS[test.level]} test ${testCode(test)}${part && `, ${part}`}`;
  draw(pdf, typeset(name, style), MARGIN, y);
  if (pages > 1) {
    const text = `Page ${page.toString()} of ${pages.toString()}`;
    draw(pdf, typeset(text, style), PAGE.width / 2, y, "center");
  }
  draw(
    pdf,
    typeset("numblitz.shanthatos.dev", style),
    PAGE.width - MARGIN,
    y,
    "right",
  );
};

const heading = (pdf: Pdf, test: PrintedTest, title: string, note: string) => {
  draw(
    pdf,
    typeset(title, { size: 20, width: WIDTH, weight: 700 }),
    MARGIN,
    34,
  );
  draw(pdf, typeset(note, { size: TEXT, width: WIDTH }), MARGIN, 59);
  const right = PAGE.width - MARGIN;
  draw(
    pdf,
    typeset(`Test ${testCode(test)}`, { size: 13, width: 200, weight: 600 }),
    right,
    39,
    "right",
  );
};

const DIRECTIONS = [
  "**Don’t start until you are told to.** Solve each problem in your head and write only its answer. Scratch work isn’t allowed.",
  "**Go in order.** A right answer earns 5 points. A wrong or skipped one costs 4 points, up to the last problem you answer.",
  "**Write each answer as its blank asks.** If the blank names no form, the answer is a whole number, sometimes a negative one. Leave out zeros that aren’t needed: .5, not 0.5 or .50. Write fractions in lowest terms, and money with two decimal places, such as 8.00.",
  "**A star (*)** marks an estimate. Any whole number within 5% of the exact answer is right.",
];

/** Gives where the questions can start. */
const firstPageTop = (pdf: Pdf, test: PrintedTest) => {
  const count = test.questions.length.toString();
  heading(
    pdf,
    test,
    "Number sense test",
    `${LEVELS[test.level]}, ${count} problems, 10 minutes`,
  );

  let x = MARGIN;
  for (const [label, width] of [
    ["Name", 168],
    ["Grade", 38],
    ["School", 112],
    ["Score", 57],
  ] as const) {
    const block = typeset(label, { size: 9.5, width: 60, weight: 600 });
    draw(pdf, block, x, 84);
    x += block.width + 5;
    pdf.line(x, 84 + block.baseline + 1, width);
    x += width + 10;
  }

  let y = 106;
  for (const text of DIRECTIONS) {
    const block = typeset(text, { size: 9, width: WIDTH - 16 });
    draw(pdf, block, MARGIN + 8, y);
    y += block.height + 3.5;
  }
  pdf.frame(MARGIN, 100, WIDTH, y - 100 + 2);
  return y + 14;
};

const drawTest = (pdf: Pdf, test: PrintedTest) => {
  pdf.addPage();
  const top = firstPageTop(pdf, test);
  const nextTop = 36;
  const arrangeWith = (size: number) => {
    const rows = test.questions.map((question, i) =>
      readRow(question, i, size),
    );
    return { rows, ...arrange(rows, top, nextTop) };
  };
  const usual = arrangeWith(TEXT);
  let best = usual;
  for (const size of SMALLER_TEXTS)
    if (best.counts.length > SHEET) best = arrangeWith(size);
  // Small print that doesn't save a sheet helps nobody.
  if (best.counts.length > SHEET) best = usual;
  const { rows, counts, gap } = best;
  const pages = counts.length / 2;
  let next = 0;
  counts.forEach((count, column) => {
    const page = Math.floor(column / 2);
    const isLeft = column % 2 === 0;
    if (isLeft && page) pdf.addPage();
    if (isLeft) footer(pdf, test, { page: page + 1, pages });
    const x = MARGIN + (isLeft ? 0 : COLUMN + COLUMN_GAP);
    let y = page ? nextTop : top;
    for (const row of rows.slice(next, next + count)) {
      const { number, text, below, labels, textTop, baseline } = row;
      const firstBaseline = textTop + text.lines[0].baseline;
      draw(
        pdf,
        number,
        x + NUMBER - 5,
        y + firstBaseline - number.baseline,
        "right",
      );
      draw(pdf, text, x + NUMBER, y + textTop);

      let start = x + COLUMN - BLANK;
      let end = x + COLUMN;
      const sign = labels.before || labels.after;
      if (sign) {
        const block = typeset(sign.replace("$", "\\$"), {
          size: TEXT,
          width: BLANK,
        });
        const signY = y + baseline - block.baseline;
        if (labels.before) {
          draw(pdf, block, start, signY);
          start += block.width + 2;
        } else {
          draw(pdf, block, end, signY, "right");
          end -= block.width + 2;
        }
      }
      pdf.line(start, y + baseline + 1, end - start);
      if (below) {
        const middle = x + COLUMN - BLANK / 2;
        draw(pdf, below, middle, y + baseline + 4, "center");
      }
      y += row.height + gap;
    }
    next += count;
  });
};

const GRADING = [
  "**Score** = 5 × the number of the last problem answered − 9 × the number of wrong or skipped problems up to there.",
  "An answer is right only as it is written here. An estimate can be any whole number in its range.",
];

/** One page with every answer. */
const drawKey = (pdf: Pdf, test: PrintedTest) => {
  pdf.addPage();
  heading(pdf, test, "Answer key", `${LEVELS[test.level]} number sense test`);
  let top = 82;
  for (const text of GRADING) {
    const block = typeset(text, { size: 9, width: WIDTH });
    draw(pdf, block, MARGIN, top);
    top += block.height + 4;
  }
  top += 12;

  const columns = 4;
  const perColumn = Math.ceil(test.questions.length / columns);
  const width = WIDTH / columns;
  const height = (BOTTOM - top) / perColumn;
  test.questions.forEach((question, i) => {
    const x = MARGIN + Math.floor(i / perColumn) * width;
    const row = i % perColumn;
    const middle = top + (row + 0.5) * height;
    const number = typeset(numberOf(question, i), { size: 10.5, width });
    const answer = typeset(keyAnswer(question), {
      size: 12,
      width: width - 30,
      weight: 600,
    });
    const baseline = middle + 4;
    draw(pdf, number, x + 19, baseline - number.baseline, "right");
    draw(pdf, answer, x + 25, baseline - answer.lines[0].baseline);
    // Helps the eye to stay in its row.
    if (row % 5 === 4 && row < perColumn - 1)
      pdf.line(x, top + (row + 1) * height, width - 12, 0.4);
  });
  footer(pdf, test, { part: "answer key" });
};

const SOLUTION_TEXT = 10;
const SOLUTION_GAP = 9;
const INDENT = 25;

/** The question and its answer, such as "25 × 36 = 900". */
const solvedQuestion = (question: Question): Item[] => {
  const { units, exact } = question;
  const { after } = blankLabels(question);
  // How to write the answer can be seen, but not what base it is in.
  const isUnit = units !== after && !/^\((?!base)/.test(units);
  const answer = [`${keyAnswer(question)}${after}`, isUnit ? units : ""];
  return [
    exact === undefined ? withEquals(question.question) : question.question,
    { text: answer.filter(Boolean).join(" "), weight: 700 },
  ];
};

const readSteps = (steps: LessonStep[], question: Question) => {
  const style = { size: SOLUTION_TEXT - 0.5, width: COLUMN - INDENT };
  try {
    return steps.map(({ do: words = "", math }) =>
      typeset([[words, ...math].filter(Boolean)], style),
    );
  } catch (error) {
    // The other solutions are still worth printing.
    console.error(`no steps for ${question.question}`, error);
    return [];
  }
};

const LINE_GAP = 2.5;

const drawSolutions = (pdf: Pdf, test: PrintedTest) => {
  const solutions = test.questions.map((question, i) => {
    const blocks = [
      typeset([solvedQuestion(question)], {
        size: SOLUTION_TEXT + 1,
        width: COLUMN - INDENT,
        // The answer belongs right after "=".
        gap: 0.5,
      }),
      ...readSteps(test.steps?.[i] ?? [], question),
    ];
    const height = blocks.reduce((sum, x) => sum + x.height + LINE_GAP, 0);
    return { question, blocks, height };
  });

  const [top, nextTop] = [84, 36];
  const columns: { page: number; first: number }[] = [];
  let y = Infinity;
  const places = solutions.map(({ height }, i) => {
    if (y + height > BOTTOM) {
      const page = Math.floor(columns.length / 2);
      columns.push({ page, first: i });
      y = page ? nextTop : top;
    }
    const place = { column: columns.length - 1, y };
    y += height + SOLUTION_GAP;
    return place;
  });

  const pages = Math.ceil(columns.length / 2);
  solutions.forEach(({ question, blocks }, i) => {
    const { column, y: start } = places[i];
    if (columns[column].first === i && column % 2 === 0) {
      pdf.addPage();
      if (!column)
        heading(
          pdf,
          test,
          "Solutions",
          "One way to work out each problem in your head.",
        );
      footer(pdf, test, { part: "solutions", page: column / 2 + 1, pages });
    }
    const x = MARGIN + (column % 2) * (COLUMN + COLUMN_GAP);
    const number = typeset(numberOf(question, i), {
      size: SOLUTION_TEXT + 1,
      width: INDENT,
      weight: 700,
    });
    let line = start;
    const baseline = line + blocks[0].lines[0].baseline;
    draw(pdf, number, x + INDENT - 5, baseline - number.baseline, "right");
    for (const block of blocks) {
      draw(pdf, block, x + INDENT, line);
      line += block.height + LINE_GAP;
    }
  });
};

/** The test, ready to copy. */
export const printTest = (test: PrintedTest) => {
  const pdf = new Pdf(`Number sense test ${testCode(test)}`);
  drawTest(pdf, test);
  return pdf.toString();
};

/** One page of answers for quick grading, and then the solutions. */
export const printKey = (test: PrintedTest) => {
  const pdf = new Pdf(`Answer key and solutions for test ${testCode(test)}`);
  drawKey(pdf, test);
  drawSolutions(pdf, test);
  return pdf.toString();
};

/** The test, its key and the solutions in one file. */
export const printAll = (test: PrintedTest) => {
  const pdf = new Pdf(`Number sense test ${testCode(test)} with solutions`);
  drawTest(pdf, test);
  drawKey(pdf, test);
  drawSolutions(pdf, test);
  return pdf.toString();
};
