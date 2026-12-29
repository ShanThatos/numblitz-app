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

// A quiz on topics that someone picked. Problems to do in the head stand in two columns, like on
// number sense tests, and each topic is a block across the page with even rows. With any problem to
// work out on paper, all of them stand one below another, with room for the work.

/** What the paper says about a topic. */
export type PaperTopic = Pick<
  Trick,
  "name" | "category_name" | "title" | "lesson"
> & {
  tab: LearnTab;
};

const SIZE = 12.5;
const NUMBER = 27;
/** Between a problem and its blank. */
const BLANK_GAP = 14;
const COLUMN_GAP = 30;
const HALF = (WIDTH - COLUMN_GAP) / 2;
const FIGURE_TEXT = 10;
const ABOVE_FIGURE = 8;
/** Around a topic's name. Above it only if it doesn't start a page. */
const ABOVE_NAME = 16;
const BELOW_NAME = 3;
/** A problem with more lines than this in half the width needs the whole width. */
const MOST_LINES = 2;

interface Row {
  /** The name of its topic, above the first problem of it. */
  name: Block | null;
  number: Block;
  text: Block;
  figure: Drawing | null;
  labels: ReturnType<typeof blankLabels>;
  below: Block | null;
  /** Whether it is worked out on paper, not in the head. */
  hasWork: boolean;
}

const readRow = (
  question: Question,
  i: number,
  tab: LearnTab,
  title: string | null,
  width: number,
): Row => {
  const labels = blankLabels(question);
  return {
    name:
      title === null
        ? null
        : typeset(title, { size: 14, width: WIDTH, weight: 700 }),
    number: typeset(numberOf(question, i), {
      size: SIZE,
      width: NUMBER + 10,
      weight: 600,
    }),
    text: typeset(questionLines(question), {
      size: SIZE,
      width: width - NUMBER - BLANK - BLANK_GAP,
    }),
    figure: question.figure ? layoutFigure(question.figure, 400, SERIF) : null,
    labels,
    below: labels.below.length
      ? typeset([labels.below], { size: SMALL, width: BLANK + BLANK_GAP })
      : null,
    hasWork: tab !== "mental" || !!question.figure,
  };
};

/** What grows as far as the page allows. */
interface Room {
  /** From the top of a row to its first baseline, for writing on the blank. */
  writing: number;
  work: number;
  /** Below a problem, above the line that ends it. */
  gap: number;
}

type Range = Record<keyof Room, [least: number, most: number]>;
const LIST: Range = { writing: [21, 21], work: [44, 120], gap: [7, 17] };
const GRID: Range = { writing: [18, 21], work: [0, 0], gap: [2.5, 20] };

/** Where the parts of a problem are, from the top of its row. */
const placeRow = ({ text, figure, below, hasWork }: Row, room: Room) => {
  const blank = Math.max(room.writing, text.lines[0].baseline);
  const textTop = blank - text.lines[0].baseline;
  const textEnd = Math.max(
    textTop + text.height,
    blank + 4 + (below?.height ?? 0),
  );
  const figureTop = textTop + text.height + ABOVE_FIGURE;
  // Beside a drawing there is room for the work too.
  const end = Math.max(
    textEnd + (hasWork ? room.work : 0),
    figure ? figureTop + figure.height * FIGURE_TEXT : 0,
  );
  return { textTop, figureTop, blank, height: end + room.gap };
};

/** A row and where it goes. */
interface Spot {
  row: Row;
  page: number;
  x: number;
  /** Where the name starts, if it has one. */
  nameY: number;
  y: number;
  height: number;
  /** A line sets it apart from the next one below it. */
  hasLine: boolean;
}

type Plan = (rows: Row[], top: number, room: Room) => Spot[];

const nameSpace = (name: Block | null, isFirst: boolean) =>
  name ? (isFirst ? 0 : ABOVE_NAME) + name.height + BELOW_NAME : 0;

/** One below another. */
const planList: Plan = (rows, top, room) => {
  const spots: Spot[] = [];
  let page = 0;
  let y = top;
  let isFirst = true;
  rows.forEach((row, i) => {
    const { height } = placeRow(row, room);
    if (!isFirst && y + nameSpace(row.name, false) + height > BOTTOM) {
      spots[i - 1].hasLine = false;
      page++;
      y = NEXT_TOP;
      isFirst = true;
    }
    const nameY = y + (isFirst ? 0 : ABOVE_NAME);
    y += nameSpace(row.name, isFirst);
    const hasLine = i < rows.length - 1 && !rows[i + 1].name;
    spots.push({ row, page, x: MARGIN, nameY, y, height, hasLine });
    y += height;
    isFirst = false;
  });
  return spots;
};

/** Each topic in two columns of even rows, the left one first. */
const planGrid: Plan = (rows, top, room) => {
  const spots: Spot[] = [];
  let page = 0;
  let y = top;
  let isFirst = true;
  const starts = rows.flatMap(({ name }, i) => (name || !i ? [i] : []));
  starts.forEach((start, block) => {
    let left = rows.slice(start, starts.at(block + 1));
    const height = Math.max(...left.map((row) => placeRow(row, room).height));
    while (left.length) {
      const space = nameSpace(left[0].name, isFirst);
      const needed = Math.ceil(left.length / 2);
      const fitting = Math.floor((BOTTOM - y - space) / height);
      // Never one lonely row at the end of a page, if there are more.
      if (!isFirst && fitting < Math.min(2, needed)) {
        page++;
        y = NEXT_TOP;
        isFirst = true;
        continue;
      }
      const lines = Math.max(1, Math.min(needed, fitting));
      const nameY = y + (isFirst ? 0 : ABOVE_NAME);
      y += space;
      left.slice(0, 2 * lines).forEach((row, i) => {
        spots.push({
          row,
          page,
          x: MARGIN + (i < lines ? 0 : HALF + COLUMN_GAP),
          nameY,
          y: y + (i % lines) * height,
          height,
          hasLine: i % lines < lines - 1,
        });
      });
      left = left.slice(2 * lines);
      y += lines * height;
      isFirst = false;
    }
  });
  return spots;
};

const pagesOf = (spots: Spot[]) => (spots.at(-1)?.page ?? 0) + 1;

/** As few pages as possible, with the room that is left there. */
const arrange = (plan: Plan, range: Range, rows: Row[], top: number) => {
  const roomAt = (part: number): Room => {
    const at = ([least, most]: [number, number]) =>
      least + (most - least) * part;
    return {
      writing: at(range.writing),
      work: at(range.work),
      gap: at(range.gap),
    };
  };
  const steps = 100;
  const least = pagesOf(plan(rows, top, roomAt(0)));
  let step = steps;
  while (step && pagesOf(plan(rows, top, roomAt(step / steps))) > least) step--;
  const room = roomAt(step / steps);
  return { spots: plan(rows, top, room), room };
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
    title: single ?? "Math Quiz",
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
  const read = (width: number) =>
    questions.map((question, i) => {
      const topic = topics.get(question.name);
      const isNew = questions[i - 1]?.name !== question.name;
      const title = !single && !shuffled && isNew ? topic?.title : undefined;
      const tab = topic?.tab ?? "mental";
      return readRow(question, i, tab, title ?? null, width);
    });
  const halves = read(HALF);
  const isGrid = halves.every(
    ({ hasWork, text }) => !hasWork && text.lines.length <= MOST_LINES,
  );
  const { spots, room } = isGrid
    ? arrange(planGrid, GRID, halves, top)
    : arrange(planList, LIST, read(WIDTH), top);
  const width = isGrid ? HALF : WIDTH;
  const pages = pagesOf(spots);
  for (let page = 0; page < pages; page++) {
    if (page) pdf.addPage();
    footer(pdf, quiz, { page: page + 1, pages });
    for (const { row, x, y, nameY, height, hasLine } of spots.filter(
      (spot) => spot.page === page,
    )) {
      const { name, number, text, figure, labels, below } = row;
      const place = placeRow(row, room);
      const baseline = y + place.blank;
      if (name) draw(pdf, name, MARGIN, nameY);
      const numberTop = baseline - number.baseline;
      draw(pdf, number, x + NUMBER - 6, numberTop, "right");
      draw(pdf, text, x + NUMBER, y + place.textTop);
      if (figure)
        pdf.drawing(figure, x + NUMBER, y + place.figureTop, FIGURE_TEXT);
      drawBlank(pdf, labels, below, x + width, baseline);
      if (hasLine) pdf.shade(x, y + height, width, 0.5, 0.75);
    }
  }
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

const titleOf = (quiz: Quiz) => `Math Quiz ${testCode(quiz)}`;

/** The problems, ready to copy. */
export const printQuiz = (quiz: Quiz, topics: Topics) => {
  const pdf = new Pdf(titleOf(quiz));
  drawProblems(pdf, quiz, topics);
  return pdf.toString();
};

export const printQuizKey = (quiz: Quiz, topics: Topics) => {
  const pdf = new Pdf(`Answer Key, ${titleOf(quiz)}`);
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
