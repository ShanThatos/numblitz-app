import { PrintedTest, testCode } from "~/api/prints";
import { parseTex } from "~/lib/latex/parse";
import { LEVELS, SUBJECTS } from "~/lib/tournament";
import { DateTime } from "luxon";
import { PAGE, Pdf } from "./pdf";
import { draw, typeset } from "./typeset";

export const MARGIN = 38;
export const WIDTH = PAGE.width - 2 * MARGIN;
export const BOTTOM = PAGE.height - 34;
/** Where the pages after the first one start. */
export const NEXT_TOP = 36;
export const TEXT = 11.5;
export const SMALL = 8.5;

/** "25 × 36" becomes "25 × 36 =", but a question in words or an equation stays. */
export const withEquals = (question: string) => {
  const formula = /^\$([^$]*)\$$/.exec(question.trim())?.[1];
  if (formula === undefined) return question;
  const hasRelation = parseTex(formula)?.some(
    (node) => node.type === "symbol" && node.kind === "rel",
  );
  return hasRelation ? question : `$${formula} =$`;
};

/** On every page: which test it is, when it was made, and which part of it this is. */
export const footer = (
  pdf: Pdf,
  { subject, level, ...test }: PrintedTest,
  { part = "", page = 0, pages = 0 } = {},
) => {
  const y = PAGE.height - 28;
  const style = { size: SMALL, width: WIDTH };
  const kind = subject === "math" ? SUBJECTS.math : LEVELS[level];
  const made = DateTime.fromISO(test.created_at).toFormat("LLLL d, yyyy");
  const name = `${kind} test ${testCode(test)}, created ${made}`;
  draw(pdf, typeset(name, style), MARGIN, y);
  const count =
    pages > 1 ? `page ${page.toString()} of ${pages.toString()}` : "";
  const place = [part, count].filter(Boolean).join(", ");
  if (place) {
    const text = place[0].toUpperCase() + place.slice(1);
    draw(pdf, typeset(text, style), PAGE.width / 2, y, "center");
  }
  draw(pdf, typeset("numblitz.app", style), PAGE.width - MARGIN, y, "right");
};

/** The title of a part, with the code of its test. */
export const heading = (
  pdf: Pdf,
  test: PrintedTest,
  title: string,
  note: string,
) => {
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

/** The top of a test's first page. Gives where the questions can start. */
export const testTop = (
  pdf: Pdf,
  test: PrintedTest,
  {
    title,
    note,
    directions,
  }: { title: string; note: string; directions: string[] },
) => {
  heading(pdf, test, title, note);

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
  for (const text of directions) {
    const block = typeset(text, { size: 9, width: WIDTH - 16 });
    draw(pdf, block, MARGIN + 8, y);
    y += block.height + 3.5;
  }
  pdf.frame(MARGIN, 100, WIDTH, y - 100 + 2);
  return y + 14;
};
