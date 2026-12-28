import { PrintedTest, testCode } from "~/api/prints";
import { estimateRange } from "~/lib/answers";
import { layoutFigure } from "~/lib/figure/layout";
import { LEVELS, SUBJECTS } from "~/lib/tournament";
import { Solution } from "~/lib/trickPage";
import { answerIndex, drawMathKey, drawMathTest } from "./mathTest";
import {
  BOTTOM,
  footer,
  heading,
  MARGIN,
  NEXT_TOP,
  SMALL,
  testTop,
  TEXT,
  WIDTH,
  withEquals,
} from "./page";
import { Pdf } from "./pdf";
import { Block, draw, Item, SERIF, typeset } from "./typeset";

type Question = PrintedTest["questions"][number];

const COLUMN_GAP = 22;
/** The columns on both sides of a sheet. */
const SHEET = 4;
const COLUMN = (WIDTH - COLUMN_GAP) / 2;

/** For a test with so many long questions that it needs more than one sheet. */
const SMALLER_TEXTS = [11, 10.5, 10];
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
/** Signs such as %, ° and °C. */
const SIGN = /^(%|°[CF]?)$/;
/** Units in brackets say how to write the answer, except for a base. */
const NAMES_FORM = /^\((?!base)/;

/**
 * What stands at the blank: what the answer counts and how to write it. On
 * paper only one way to write an answer is right, so that a key can have it.
 */
export const blankLabels = ({ format, units }: Question) => {
  // Signs such as % follow the blank. Words go below it.
  const isSign = SIGN.test(units);
  // "(improper fraction)" already says how to write it.
  const form = NAMES_FORM.test(units) ? "" : (FORMS[format] ?? "");
  return {
    before: format === "money" ? "$" : "",
    after: isSign ? units : "",
    below: [...new Set([isSign ? "" : units, form])].filter(Boolean),
  };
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

const DIRECTIONS = [
  "**Don’t start until you are told to.** Solve each problem in your head and write only its answer. Scratch work isn’t allowed.",
  "**Go in order.** A right answer earns 5 points. A wrong or skipped one costs 4 points, up to the last problem you answer.",
  "**Write each answer as its blank asks.** If the blank names no form, the answer is a whole number, sometimes a negative one. Leave out zeros that aren’t needed: .5, not 0.5 or .50. Write fractions in lowest terms, and money with two decimal places, such as 8.00.",
  "**A star (*)** marks an estimate. Any whole number within 5% of the exact answer is right.",
];

const drawTest = (pdf: Pdf, test: PrintedTest) => {
  pdf.addPage();
  const count = test.questions.length.toString();
  const top = testTop(pdf, test, {
    title: "Number sense test",
    note: `${LEVELS[test.level]}, ${count} problems, 10 minutes`,
    directions: DIRECTIONS,
  });
  const arrangeWith = (size: number) => {
    const rows = test.questions.map((question, i) =>
      readRow(question, i, size),
    );
    return { rows, ...arrange(rows, top, NEXT_TOP) };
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
    let y = page ? NEXT_TOP : top;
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

/** The question and its answer, such as "25 × 36 = 900", or "900 (C)" with choices. */
const solvedQuestion = (question: Question): Item[] => {
  if (question.choices) {
    const right = question.choices[answerIndex(question)];
    return [
      withEquals(question.question),
      { text: `${right} (${question.answer})`, weight: 700 },
    ];
  }
  const { units, exact } = question;
  const { after } = blankLabels(question);
  // How to write the answer can be seen, but not what base it is in.
  const isUnit = units !== after && !NAMES_FORM.test(units);
  const answer = [`${keyAnswer(question)}${after}`, isUnit ? units : ""];
  return [
    exact === undefined ? withEquals(question.question) : question.question,
    { text: answer.filter(Boolean).join(" "), weight: 700 },
  ];
};

/** Every way to work out a question, each below its name. */
const readSolutions = (solutions: Solution[], question: Question) => {
  const style = { size: SOLUTION_TEXT - 0.5, width: COLUMN - INDENT };
  try {
    return solutions.flatMap(({ name, steps }) => [
      ...(name ? [typeset(name, { ...style, weight: 600 })] : []),
      ...steps.map(({ do: words = "", math }) =>
        typeset([[words, ...math].filter(Boolean)], style),
      ),
    ]);
  } catch (error) {
    // The other solutions are still worth printing.
    console.error(`no steps for ${question.question}`, error);
    return [];
  }
};

const LINE_GAP = 2.5;
/** The size of the text in a drawing, which is smaller here than on the test. */
const FIGURE_TEXT = 7.5;
/** Above and below a drawing. */
const AROUND = 5;

/** Leaves out questions without steps, because the key has their answers. */
const drawSolutions = (pdf: Pdf, test: PrintedTest) => {
  const solutions = test.questions.flatMap((question, i) => {
    const steps = readSolutions(test.solutions?.[i] ?? [], question);
    if (!steps.length) return [];
    const blocks = [
      typeset([solvedQuestion(question)], {
        size: SOLUTION_TEXT + 1,
        width: COLUMN - INDENT,
        // The answer belongs right after "=".
        gap: 0.5,
      }),
      ...steps,
    ];
    const figure = question.figure
      ? layoutFigure(question.figure, 400, SERIF)
      : null;
    const height =
      blocks.reduce((sum, x) => sum + x.height + LINE_GAP, 0) +
      (figure ? figure.height * FIGURE_TEXT + 2 * AROUND : 0);
    return [{ number: numberOf(question, i), blocks, figure, height }];
  });
  const isAll = solutions.length === test.questions.length;

  const top = 84;
  const columns: { page: number; first: number }[] = [];
  let y = Infinity;
  const places = solutions.map(({ height }, i) => {
    if (y + height > BOTTOM) {
      const page = Math.floor(columns.length / 2);
      columns.push({ page, first: i });
      y = page ? NEXT_TOP : top;
    }
    const place = { column: columns.length - 1, y };
    y += height + SOLUTION_GAP;
    return place;
  });

  const pages = Math.ceil(columns.length / 2);
  solutions.forEach(({ number: label, blocks, figure }, i) => {
    const { column, y: start } = places[i];
    if (columns[column].first === i && column % 2 === 0) {
      pdf.addPage();
      if (!column)
        heading(
          pdf,
          test,
          "Solutions",
          [
            `How to work out ${isAll ? "each problem" : "these problems"}${test.subject === "math" ? "" : " in your head"}.`,
            ...(isAll ? [] : ["The other answers are in the answer key."]),
          ].join(" "),
        );
      footer(pdf, test, { part: "solutions", page: column / 2 + 1, pages });
    }
    const x = MARGIN + (column % 2) * (COLUMN + COLUMN_GAP);
    const number = typeset(label, {
      size: SOLUTION_TEXT + 1,
      width: INDENT,
      weight: 700,
    });
    let line = start;
    const baseline = line + blocks[0].lines[0].baseline;
    draw(pdf, number, x + INDENT - 5, baseline - number.baseline, "right");
    blocks.forEach((block, j) => {
      draw(pdf, block, x + INDENT, line);
      line += block.height + LINE_GAP;
      if (j || !figure) return;
      pdf.drawing(figure, x + INDENT, line + AROUND, FIGURE_TEXT);
      line += figure.height * FIGURE_TEXT + 2 * AROUND;
    });
  });
};

const PARTS = {
  number_sense: { drawTest, drawKey },
  math: { drawTest: drawMathTest, drawKey: drawMathKey },
};

/** "Elementary number sense test 7F3A0", for the window that shows the file. */
const titleOf = (test: PrintedTest) =>
  `${LEVELS[test.level]} ${SUBJECTS[test.subject].toLowerCase()} test ${testCode(test)}`;

/** The test, ready to copy. */
export const printTest = (test: PrintedTest) => {
  const pdf = new Pdf(titleOf(test));
  PARTS[test.subject].drawTest(pdf, test);
  return pdf.toString();
};

/** One page of answers for quick grading, and then the solutions. */
export const printKey = (test: PrintedTest) => {
  const pdf = new Pdf(`Answer key and solutions, ${titleOf(test)}`);
  PARTS[test.subject].drawKey(pdf, test);
  drawSolutions(pdf, test);
  return pdf.toString();
};

/** The test, its key and the solutions in one file. */
export const printAll = (test: PrintedTest) => {
  const pdf = new Pdf(`${titleOf(test)} with solutions`);
  PARTS[test.subject].drawTest(pdf, test);
  PARTS[test.subject].drawKey(pdf, test);
  drawSolutions(pdf, test);
  return pdf.toString();
};
