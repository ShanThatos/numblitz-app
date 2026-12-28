import { PrintedTest } from "~/api/prints";
import { Drawing, layoutFigure } from "~/lib/figure/layout";
import { LEVELS } from "~/lib/tournament";
import {
  BOTTOM,
  footer,
  heading,
  MARGIN,
  NEXT_TOP,
  testTop,
  TEXT,
  WIDTH,
  withEquals,
} from "./page";
import { Pdf } from "./pdf";
import { Block, draw, SERIF, typeset } from "./typeset";

// A general math test, laid out like real ones: the questions go across the page, each with its
// five choices below it.

type Question = PrintedTest["questions"][number];

const LETTERS = "ABCDE";
/** The line for the letter, left of the number. */
const BLANK = 30;
const NUMBER = 24;
const INDENT = BLANK + NUMBER;
/** The size of the text in a drawing. */
const FIGURE_TEXT = 10;
const LETTER = 16;
const CHOICE_GAP = 12;
const ROOM = WIDTH - INDENT;
/** Between a question and its choices. */
const INSIDE = 4;
/** Above and below a drawing. */
const AROUND = 7;
const LEAST_GAP = 10;
/** More room than this between questions helps nobody. */
const MOST_GAP = 60;

export const answerIndex = ({ answer }: Pick<Question, "answer">) =>
  LETTERS.indexOf(answer);

interface Row {
  number: Block;
  text: Block;
  /** Below the text, and how far below the top. */
  figure: { drawing: Drawing; top: number } | null;
  /** Where each choice is, from the start and the top of the question. */
  choices: { letter: Block; block: Block; x: number; baseline: number }[];
  height: number;
}

/** All five in one line, or fewer if some are long. */
const COLUMNS = [5, 3, 1];

const readRow = (question: Question, i: number): Row => {
  const style = { size: TEXT, width: ROOM };
  const text = typeset(withEquals(question.question), style);
  const blocks = (question.choices ?? []).map((choice, j) => ({
    letter: typeset(`${LETTERS[j]}.`, style),
    block: typeset(choice, { ...style, width: ROOM - LETTER }),
  }));
  const widest = Math.max(...blocks.map(({ block }) => block.width));
  const columns =
    COLUMNS.find((n) => LETTER + widest + CHOICE_GAP <= ROOM / n) ?? 1;
  const choices: Row["choices"] = [];
  let height = text.height;
  const drawing = question.figure
    ? layoutFigure(question.figure, 400, SERIF)
    : null;
  const figure = drawing && { drawing, top: height + AROUND };
  if (drawing) height += drawing.height * FIGURE_TEXT + 2 * AROUND;
  for (let first = 0; first < blocks.length; first += columns) {
    const line = blocks.slice(first, first + columns);
    // Their first lines are level, however tall their fractions are.
    const above = Math.max(...line.map(({ block }) => block.lines[0].baseline));
    const baseline = height + INSIDE + above;
    line.forEach((choice, j) =>
      choices.push({ ...choice, x: (j * ROOM) / columns, baseline }),
    );
    height = Math.max(
      ...line.map(
        ({ block }) => baseline + block.height - block.lines[0].baseline,
      ),
    );
  }
  return {
    number: typeset(`${(i + 1).toString()}.`, { ...style, weight: 600 }),
    text,
    figure,
    choices,
    height,
  };
};

/** How many questions each page gets. */
const fill = (rows: Row[], top: number, gap: number) => {
  const counts = [0];
  let y = top;
  for (const { height } of rows) {
    if (y + height > BOTTOM - AROUND) {
      counts.push(0);
      y = NEXT_TOP;
    }
    counts[counts.length - 1]++;
    y += height + gap;
  }
  return counts;
};

/** Both sides of as few sheets as possible, with all the room that is left for the work. */
const arrange = (rows: Row[], top: number) => {
  const least = fill(rows, top, LEAST_GAP).length;
  const pages = least + (least % 2);
  let gap = LEAST_GAP;
  while (gap < MOST_GAP && fill(rows, top, gap + 0.25).length <= pages)
    gap += 0.25;
  return { counts: fill(rows, top, gap), gap };
};

const minutesOf = (test: PrintedTest) =>
  Math.round(test.questions.length * 0.8).toString();

const directionsFor = (test: PrintedTest) => [
  `**Don’t start until you are told to.** You have ${minutesOf(test)} minutes. You can work on this paper, but calculators aren’t allowed.`,
  "**Write the letter** of the one best answer on the line beside each number.",
  "**Skip what you can’t solve.** A right answer earns 5 points, a wrong one costs 2 points, and a skipped one costs nothing.",
];

export const drawMathTest = (pdf: Pdf, test: PrintedTest) => {
  pdf.addPage();
  const top = testTop(pdf, test, {
    title: "General math test",
    note: `${LEVELS[test.level]}, ${test.questions.length.toString()} problems, ${minutesOf(test)} minutes`,
    directions: directionsFor(test),
  });
  const rows = test.questions.map(readRow);
  const { counts, gap } = arrange(rows, top);
  let next = 0;
  counts.forEach((count, page) => {
    if (page) pdf.addPage();
    footer(pdf, test, { page: page + 1, pages: counts.length });
    let y = page ? NEXT_TOP : top;
    for (const { number, text, figure, choices, height } of rows.slice(
      next,
      next + count,
    )) {
      const first = y + text.lines[0].baseline;
      const x = MARGIN + INDENT;
      pdf.line(MARGIN, first + 1, BLANK - 4);
      draw(pdf, number, x - 5, first - number.baseline, "right");
      draw(pdf, text, x, y);
      if (figure) pdf.drawing(figure.drawing, x, y + figure.top, FIGURE_TEXT);
      for (const { letter, block, x: start, baseline } of choices) {
        draw(pdf, letter, x + start, y + baseline - letter.baseline);
        draw(
          pdf,
          block,
          x + start + LETTER,
          y + baseline - block.lines[0].baseline,
        );
      }
      y += height + gap;
    }
    next += count;
  });
};

const GRADING = [
  "**Score** = 5 × the number of right answers − 2 × the number of wrong ones. Skipped problems don’t count.",
  "**In a tie**, the student with the larger part of their answers right wins.",
];

/** One page with every letter, and the answer it stands for. */
export const drawMathKey = (pdf: Pdf, test: PrintedTest) => {
  pdf.addPage();
  heading(
    pdf,
    test,
    "Answer key",
    `${LEVELS[test.level]} general math test`,
    true,
  );
  let top = 82;
  for (const text of GRADING) {
    const block = typeset(text, { size: 9, width: WIDTH });
    draw(pdf, block, MARGIN, top);
    top += block.height + 4;
  }
  top += 12;

  const columns = 3;
  const perColumn = Math.ceil(test.questions.length / columns);
  const width = WIDTH / columns;
  const height = (BOTTOM - top) / perColumn;
  test.questions.forEach((question, i) => {
    const x = MARGIN + Math.floor(i / perColumn) * width;
    const row = i % perColumn;
    const baseline = top + (row + 0.5) * height + 4;
    const style = { size: 11, width: width - 50 };
    const number = typeset(`${(i + 1).toString()}.`, style);
    const letter = typeset(question.answer, {
      ...style,
      size: 12.5,
      weight: 700,
    });
    const answer = typeset(
      question.choices?.[answerIndex(question)] ?? "",
      style,
    );
    draw(pdf, number, x + 19, baseline - number.baseline, "right");
    draw(pdf, letter, x + 26, baseline - letter.baseline);
    draw(pdf, answer, x + 46, baseline - answer.baseline);
    // Helps the eye to stay in its row.
    if (row % 5 === 4 && row < perColumn - 1)
      pdf.line(x, top + (row + 1) * height, width - 12, 0.4);
  });
  footer(pdf, test, { part: "answer key" });
};
