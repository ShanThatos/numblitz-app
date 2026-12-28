import { PrintedQuiz, testCode } from "~/api/prints";
import { LearnTab, Trick } from "~/api/tricks";
import { Drawing, layoutFigure } from "~/lib/figure/layout";
import { drawAnswers } from "./answers";
import { drawExplanations } from "./explanations";
import {
  BOTTOM,
  footer,
  MARGIN,
  NEXT_TOP,
  SMALL,
  testTop,
  TEXT,
  WIDTH,
} from "./page";
import { Pdf } from "./pdf";
import {
  BLANK,
  blankLabels,
  drawBlank,
  numberOf,
  Question,
  questionLines,
} from "./question";
import { topicsLine } from "./topicsLine";
import { Block, draw, SERIF, typeset } from "./typeset";

// A quiz on topics that someone picked. Tricks to do in the head and problems to work out on paper
// share one layout: two columns, where a trick's problem has its blank beside it, and other problems
// have room for the work and the blank below that.

/** What the paper says about a topic. */
export type PaperTopic = Pick<
  Trick,
  "name" | "category_name" | "title" | "lesson"
> & {
  tab: LearnTab;
};

const COLUMN_GAP = 26;
const COLUMN = (WIDTH - COLUMN_GAP) / 2;
const NUMBER = 23;
const BLANK_GAP = 8;
/** Room to write on the blank. */
const WRITING = 17;
const FIGURE_TEXT = 9;
/** Above and below a drawing. */
const AROUND = 6;
/** Room for the work, which grows as far as the page allows. */
const LEAST_WORK = 34;
const MOST_WORK = 130;
const LEAST_GAP = 9;
const MOST_GAP = 22;
/** Below a topic's name, and above it unless it starts a column. */
const BELOW_NAME = 9;
const ABOVE_NAME = 10;
/** A trick's problem with more lines beside its blank gets the whole width. */
const MOST_LINES = 3;

interface Row {
  /** The name of its topic, above the first problem of it. */
  name: Block | null;
  number: Block;
  text: Block;
  figure: Drawing | null;
  labels: ReturnType<typeof blankLabels>;
  below: Block | null;
  /** Whether the blank is below the problem, with room for the work. */
  hasWork: boolean;
}

const readRow = (
  question: Question,
  i: number,
  tab: LearnTab,
  title: string | null,
): Row => {
  const typesetIn = (width: number) =>
    typeset(questionLines(question), { size: TEXT, width });
  const beside = typesetIn(COLUMN - NUMBER - BLANK - BLANK_GAP);
  const hasWork =
    tab !== "mental" || !!question.figure || beside.lines.length > MOST_LINES;
  const labels = blankLabels(question);
  return {
    name:
      title === null
        ? null
        : typeset(title, { size: 13, width: COLUMN, weight: 700 }),
    number: typeset(numberOf(question, i), {
      size: TEXT,
      width: NUMBER + 10,
      weight: 600,
    }),
    text: hasWork ? typesetIn(COLUMN - NUMBER) : beside,
    figure: question.figure ? layoutFigure(question.figure, 400, SERIF) : null,
    labels,
    below: labels.below.length
      ? typeset([labels.below], { size: SMALL, width: BLANK })
      : null,
    hasWork,
  };
};

/** Where the parts of a row are, from its top. */
const placeRow = (
  { name, text, figure, below, hasWork }: Row,
  work: number,
  isFirst: boolean,
) => {
  const nameTop = name && !isFirst ? ABOVE_NAME : 0;
  const top = name ? nameTop + name.height + BELOW_NAME : 0;
  const textTop = hasWork ? top : top + Math.max(0, WRITING - text.baseline);
  const figureTop = textTop + text.height + AROUND;
  const end = figure
    ? figureTop + figure.height * FIGURE_TEXT + AROUND
    : textTop + text.height;
  const blank = hasWork ? end + work : textTop + text.baseline;
  const height = Math.max(end, blank + 4 + (below?.height ?? 0));
  return { nameTop, textTop, figureTop, blank, height };
};

interface Room {
  work: number;
  gap: number;
}

/** How many rows each column gets. */
const fill = (
  rows: Row[],
  heightOf: (column: number) => number,
  room: Room,
) => {
  const counts = [0];
  let used = 0;
  for (const row of rows) {
    const column = counts.length - 1;
    const { height } = placeRow(row, room.work, !counts[column]);
    if (counts[column] && used + height > heightOf(column)) {
      counts.push(1);
      used = placeRow(row, room.work, true).height + room.gap;
    } else {
      counts[column]++;
      used += height + room.gap;
    }
  }
  return counts;
};

/** As few pages as possible, with the room that is left for the work. */
const arrange = (rows: Row[], top: number) => {
  const pagesOf = (counts: number[]) => Math.ceil(counts.length / 2);
  const heightOf = (column: number) => BOTTOM - (column < 2 ? top : NEXT_TOP);
  const roomAt = (part: number): Room => ({
    work: LEAST_WORK + (MOST_WORK - LEAST_WORK) * part,
    gap: LEAST_GAP + (MOST_GAP - LEAST_GAP) * part,
  });
  const least = pagesOf(fill(rows, heightOf, roomAt(0)));
  let part = 0;
  const step = 0.01;
  while (
    part + step <= 1 &&
    pagesOf(fill(rows, heightOf, roomAt(part + step))) <= least
  )
    part += step;
  const room = roomAt(part);
  const counts = fill(rows, heightOf, room);

  // The last page gets two columns of about the same height, not one long one.
  const lastPage = 2 * (least - 1);
  const before = counts.slice(0, lastPage);
  const rest = rows.slice(before.reduce((sum, count) => sum + count, 0));
  const columnHeight = (some: Row[]) =>
    some.reduce(
      (sum, row, i) => sum + placeRow(row, room.work, !i).height + room.gap,
      0,
    );
  const splits = rest.map((_, i) => ({
    left: i + 1,
    height: Math.max(
      columnHeight(rest.slice(0, i + 1)),
      columnHeight(rest.slice(i + 1)),
    ),
  }));
  const { left } = splits.reduce((a, b) => (b.height < a.height ? b : a));
  return { counts: [...before, left, rest.length - left], room };
};

const directionsFor = (questions: Question[]) => {
  const plain = questions.some(
    (question) => blankLabels(question).below.length > 0,
  )
    ? ["Write each answer as its blank asks, with fractions in lowest terms."]
    : [];
  const estimates = questions.some(({ exact }) => exact !== undefined)
    ? [
        "**A star (*)** marks an estimate. Any whole number within 5% of the exact answer is right.",
      ]
    : [];
  return [...plain, ...estimates];
};

const countOf = (count: number) =>
  `${count.toString()} ${count === 1 ? "problem" : "problems"}`;

type Quiz = PrintedQuiz;
/** By name. A page can be gone since the quiz was made. */
type Topics = Map<string, PaperTopic>;

const titlesOf = (quiz: Quiz, topics: Topics) =>
  quiz.topics.flatMap(({ name }) => topics.get(name)?.title ?? []);

const drawProblems = (pdf: Pdf, quiz: Quiz, topics: Topics) => {
  pdf.addPage();
  const { questions, shuffled } = quiz;
  const titles = titlesOf(quiz, topics);
  const single = quiz.topics.length === 1 ? titles.at(0) : undefined;
  const top = testTop(pdf, quiz, {
    title: single ?? "Math quiz",
    note: single
      ? countOf(questions.length)
      : `${countOf(questions.length)}: ${topicsLine(titles)}`,
    directions: directionsFor(questions),
    blanks: [
      ["Name", 230],
      ["Date", 90],
      ["Score", 82],
    ],
  });
  const rows = questions.map((question, i) => {
    const topic = topics.get(question.name);
    const isNew = questions[i - 1]?.name !== question.name;
    const title = !single && !shuffled && isNew ? topic?.title : undefined;
    return readRow(question, i, topic?.tab ?? "mental", title ?? null);
  });
  const { counts, room } = arrange(rows, top);
  const pages = counts.length / 2;
  let next = 0;
  counts.forEach((count, column) => {
    const page = Math.floor(column / 2);
    const isLeft = column % 2 === 0;
    if (isLeft && page) pdf.addPage();
    if (isLeft) footer(pdf, quiz, { page: page + 1, pages });
    const x = MARGIN + (isLeft ? 0 : COLUMN + COLUMN_GAP);
    let y = page ? NEXT_TOP : top;
    rows.slice(next, next + count).forEach((row, i) => {
      const { name, number, text, figure, labels, below } = row;
      const place = placeRow(row, room.work, !i);
      if (name) {
        draw(pdf, name, x, y + place.nameTop);
        pdf.line(x, y + place.nameTop + name.height + 1.5, COLUMN, 0.5);
      }
      const first = y + place.textTop + text.lines[0].baseline;
      draw(pdf, number, x + NUMBER - 5, first - number.baseline, "right");
      draw(pdf, text, x + NUMBER, y + place.textTop);
      if (figure)
        pdf.drawing(figure, x + NUMBER, y + place.figureTop, FIGURE_TEXT);
      drawBlank(pdf, labels, below, x + COLUMN, y + place.blank);
      y += place.height + room.gap;
    });
    next += count;
  });
};

const drawKey = (pdf: Pdf, quiz: Quiz, topics: Topics) => {
  const hasEstimates = quiz.questions.some(({ exact }) => exact !== undefined);
  drawAnswers(pdf, quiz, {
    note: topicsLine(titlesOf(quiz, topics), 2),
    grading: hasEstimates
      ? ["An estimate can be any whole number in its range."]
      : [],
  });
};

const explain = (pdf: Pdf, quiz: Quiz, topics: Topics) => {
  drawExplanations(
    pdf,
    quiz,
    quiz.topics.flatMap(({ name }) => topics.get(name) ?? []),
  );
};

const titleOf = (quiz: Quiz) => `Math quiz ${testCode(quiz)}`;

/** The problems, ready to copy. */
export const printQuiz = (quiz: Quiz, topics: Topics) => {
  const pdf = new Pdf(titleOf(quiz));
  drawProblems(pdf, quiz, topics);
  return pdf.toString();
};

export const printQuizKey = (quiz: Quiz, topics: Topics) => {
  const pdf = new Pdf(`Answer key, ${titleOf(quiz)}`);
  drawKey(pdf, quiz, topics);
  return pdf.toString();
};

/** What each topic's page teaches. */
export const printExplanations = (quiz: Quiz, topics: Topics) => {
  const pdf = new Pdf(`Explanations, ${titleOf(quiz)}`);
  explain(pdf, quiz, topics);
  return pdf.toString();
};

export const printQuizAll = (quiz: Quiz, topics: Topics) => {
  const pdf = new Pdf(`${titleOf(quiz)} with explanations`);
  explain(pdf, quiz, topics);
  drawProblems(pdf, quiz, topics);
  drawKey(pdf, quiz, topics);
  return pdf.toString();
};
