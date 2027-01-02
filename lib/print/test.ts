import { PrintedTest, testCode } from "~/api/prints";
import { layoutFigure } from "~/lib/figure/layout";
import { LEVELS, SUBJECTS } from "~/lib/tournament";
import { Borrowed, Solution } from "~/lib/trickPage";
import { drawAnswers } from "./answers";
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
import {
  BLANK,
  blankLabels,
  drawBlank,
  keyAnswer,
  NAMES_FORM,
  numberOf,
  Question,
  questionLines,
} from "./question";
import { Block, draw, Item, SERIF, typeset } from "./typeset";

const COLUMN_GAP = 22;
const SHEET = 4;
const COLUMN = (WIDTH - COLUMN_GAP) / 2;

interface Fit {
  size: number;
  wider: number;
  writing: number;
  rowTop: number;
}
const FITS: Fit[] = [
  { size: TEXT, wider: 0, writing: 17, rowTop: 5 },
  { size: TEXT, wider: 0, writing: 15, rowTop: 3 },
  { size: TEXT, wider: 14, writing: 15, rowTop: 3 },
  ...Array.from({ length: 15 }, (_, i) => ({
    size: 11 - i / 2,
    wider: 14,
    writing: Math.max(8, 14 - i / 2),
    rowTop: 2,
  })),
];
const NUMBER = 21;
const BLANK_GAP = 8;
const LEAST_GAP = 3;
const MOST_GAP = 18;

interface Row {
  number: Block;
  text: Block;
  below: Block | null;
  labels: ReturnType<typeof blankLabels>;
  textTop: number;
  baseline: number;
  height: number;
}

const readRow = (
  question: Question,
  i: number,
  { size, wider, writing, rowTop }: Fit,
): Row => {
  const text = typeset(questionLines(question), {
    size,
    width: COLUMN + wider - NUMBER - BLANK - BLANK_GAP,
  });
  const labels = blankLabels(question);
  const below = labels.below.length
    ? typeset([labels.below], { size: Math.min(SMALL, size), width: BLANK })
    : null;
  const textTop = Math.max(rowTop, writing - text.baseline);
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

const arrange = (rows: Row[], top: number) => {
  for (let pages = 1; 2 * pages <= SHEET; pages++) {
    const columns = Array.from(
      { length: 2 * pages },
      (_, i) => BOTTOM - (i < 2 ? top : NEXT_TOP),
    );
    let counts = fill(rows, columns, LEAST_GAP);
    if (!counts) continue;
    let gap = LEAST_GAP;
    while (gap < MOST_GAP) {
      const roomier = fill(rows, columns, gap + 0.25);
      if (!roomier) break;
      counts = roomier;
      gap += 0.25;
    }
    return { counts, gap };
  }
  return null;
};

export const fitOnSheet = (questions: Question[], top: number) => {
  for (const fit of FITS) {
    const rows = questions.map((question, i) => readRow(question, i, fit));
    const columns = arrange(rows, top);
    if (columns) return { fit, rows, ...columns };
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
    title: "Number Sense Test",
    note: `${LEVELS[test.level]}, ${count} problems, ${(test.questions.length / 8).toString()} minutes`,
    directions: DIRECTIONS,
  });
  const best = fitOnSheet(test.questions, top);
  if (!best) throw new Error("this test doesn't fit on two pages");
  const { fit, rows, counts, gap } = best;
  const width = COLUMN + fit.wider;
  const pages = counts.length / 2;
  let next = 0;
  counts.forEach((count, column) => {
    const page = Math.floor(column / 2);
    const isLeft = column % 2 === 0;
    if (isLeft && page) pdf.addPage();
    if (isLeft) footer(pdf, test, { page: page + 1, pages });
    const x = MARGIN + (isLeft ? -fit.wider : COLUMN + COLUMN_GAP);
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

      drawBlank(pdf, labels, below, x + width, y + baseline);
      y += row.height + gap;
    }
    next += count;
  });
};

const GRADING = [
  "**Score** = 5 × the number of the last problem answered − 9 × the number of wrong or skipped problems up to there.",
  "An answer is right only as it is written here. An estimate can be any whole number in its range.",
];

const drawKey = (pdf: Pdf, test: PrintedTest) => {
  drawAnswers(pdf, test, {
    note: `${LEVELS[test.level]} Number Sense Test`,
    grading: GRADING,
  });
};

const SOLUTION_TEXT = 10;
const SOLUTION_GAP = 9;
const INDENT = 25;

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
  const isUnit = units !== after && !NAMES_FORM.test(units);
  const answer = [`${keyAnswer(question)}${after}`, isUnit ? units : ""];
  return [
    exact === undefined ? withEquals(question.question) : question.question,
    { text: answer.filter(Boolean).join(" "), weight: 700 },
  ];
};

const borrowed = ({ name, problem, steps }: Borrowed) =>
  [
    `${name}, ${problem}:`,
    ...steps.flatMap(({ do: words = "", math }) => [words, ...math]),
  ].filter(Boolean);

const readSolutions = (solutions: Solution[], question: Question) => {
  const style = { size: SOLUTION_TEXT - 0.5, width: COLUMN - INDENT };
  try {
    return solutions.flatMap(({ name, steps }) => [
      ...(name ? [typeset(name, { ...style, weight: 600 })] : []),
      ...steps.flatMap(({ do: words = "", math, how }) => [
        typeset([[words, ...math].filter(Boolean)], style),
        ...(how ? [typeset([borrowed(how)], { ...style, size: 8.5 })] : []),
      ]),
    ]);
  } catch (error) {
    console.error(`no steps for ${question.question}`, error);
    return [];
  }
};

const LINE_GAP = 2.5;
const FIGURE_TEXT = 7.5;
const AROUND = 5;

const drawSolutions = (pdf: Pdf, test: PrintedTest) => {
  const solutions = test.questions.flatMap((question, i) => {
    const steps = readSolutions(test.solutions?.[i] ?? [], question);
    if (!steps.length) return [];
    const blocks = [
      typeset([solvedQuestion(question)], {
        size: SOLUTION_TEXT + 1,
        width: COLUMN - INDENT,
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

const titleOf = (test: PrintedTest) =>
  `${LEVELS[test.level]} ${SUBJECTS[test.subject]} Test ${testCode(test)}`;

export const printTest = (test: PrintedTest) => {
  const pdf = new Pdf(titleOf(test));
  PARTS[test.subject].drawTest(pdf, test);
  return pdf.toString();
};

export const printKey = (test: PrintedTest) => {
  const pdf = new Pdf(`Answer Key and Solutions, ${titleOf(test)}`);
  PARTS[test.subject].drawKey(pdf, test);
  drawSolutions(pdf, test);
  return pdf.toString();
};

export const printAll = (test: PrintedTest) => {
  const pdf = new Pdf(`${titleOf(test)} with solutions`);
  PARTS[test.subject].drawTest(pdf, test);
  PARTS[test.subject].drawKey(pdf, test);
  drawSolutions(pdf, test);
  return pdf.toString();
};
