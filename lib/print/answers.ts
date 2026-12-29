import { BOTTOM, footer, heading, MARGIN, Printed, WIDTH } from "./page";
import { Pdf } from "./pdf";
import { keyAnswer, numberOf, Question } from "./question";
import { draw, typeset } from "./typeset";

const COLUMNS = 4;
/** A short quiz doesn't need the whole page. */
const TALLEST_ROW = 34;

/** One page with every answer, for number sense tests and quizzes. */
export const drawAnswers = (
  pdf: Pdf,
  print: Printed & { questions: Question[] },
  { note, grading }: { note: string; grading: string[] },
) => {
  pdf.addPage();
  heading(pdf, print, "Answer Key", note, true);
  let top = 88;
  for (const text of grading) {
    const block = typeset(text, { size: 9, width: WIDTH });
    draw(pdf, block, MARGIN, top);
    top += block.height + 4;
  }
  top += 8;

  const perColumn = Math.ceil(print.questions.length / COLUMNS);
  const width = WIDTH / COLUMNS;
  const height = Math.min(TALLEST_ROW, (BOTTOM - top) / perColumn);
  print.questions.forEach((question, i) => {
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
  footer(pdf, print, { part: "answer key" });
};
