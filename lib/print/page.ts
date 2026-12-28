import { PrintSummary, testCode } from "~/api/prints";
import { SHAPE } from "~/components/ui/Logo";
import { parseTex } from "~/lib/latex/parse";
import { LEVELS } from "~/lib/tournament";
import { DateTime } from "luxon";
import { toQR } from "toqr";
import { toCurves } from "./outlines";
import { PAGE, Pdf } from "./pdf";
import { draw, SANS, SERIF, typeset } from "./typeset";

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

export type Printed = Pick<
  PrintSummary,
  "id" | "created_at" | "subject" | "level"
>;

const SITE = "numblitz.app";
const ONLINE = `https://${SITE}`;
const LOGO = toCurves(SHAPE);
const LOGO_SIZE = 44;

const drawLogo = (pdf: Pdf, x: number, y: number, size: number) => {
  pdf.path(LOGO, { x, y, scale: size / LOGO_SIZE }, { fill: 0 });
};

/** Our logo and name. `x` is where they end, and `y` their top. */
export const drawBrand = (pdf: Pdf, x: number, y: number) => {
  const style = { size: 14.5, width: 200, weight: 700, font: SANS } as const;
  const name = typeset("NumBlitz", style);
  draw(pdf, name, x, y + 1, "right");
  drawLogo(pdf, x - name.width - 21, y - 0.5, 16);
};

/** A code that phones open. `x` is its right edge. */
export const drawCode = (
  pdf: Pdf,
  path: string,
  x: number,
  y: number,
  size: number,
) => {
  const modules = toQR(ONLINE + path);
  const side = Math.sqrt(modules.length);
  const step = size / side;
  const squares: string[] = [];
  modules.forEach((isDark, i) => {
    if (!isDark) return;
    const [left, top] = [i % side, Math.floor(i / side)];
    const [right, bottom] = [left + 1, top + 1];
    squares.push(
      `M${left.toString()} ${top.toString()}L${right.toString()} ${top.toString()}L${right.toString()} ${bottom.toString()}L${left.toString()} ${bottom.toString()}Z`,
    );
  });
  pdf.path(squares.join(""), { x: x - size, y, scale: step }, { fill: 0 });
};

/** On every page: what it is, when it was made, and which part of it this is. */
export const footer = (
  pdf: Pdf,
  { subject, level, ...print }: Printed,
  { part = "", page = 0, pages = 0, font = SERIF } = {},
) => {
  const y = PAGE.height - 28;
  const isSerif = font === SERIF;
  // Letters of the website's font are larger.
  const style = { size: isSerif ? SMALL : 7.5, width: WIDTH, font };
  const kind = level
    ? `${LEVELS[level]}${subject === "math" ? " math" : ""} test`
    : "Quiz";
  const made = DateTime.fromISO(print.created_at).toFormat("LLLL d, yyyy");
  const name = `${kind} ${testCode(print)}, created ${made}`;
  draw(pdf, typeset(name, style), MARGIN, y);
  const count =
    pages > 1 ? `page ${page.toString()} of ${pages.toString()}` : "";
  const place = [part, count].filter(Boolean).join(", ");
  if (place) {
    const text = place[0].toUpperCase() + place.slice(1);
    draw(pdf, typeset(text, style), PAGE.width / 2, y, "center");
  }
  const site = typeset(SITE, { ...style, size: 9, weight: 600, font: SANS });
  draw(pdf, site, PAGE.width - MARGIN, y - 0.5, "right");
  drawLogo(pdf, PAGE.width - MARGIN - site.width - 13, y - 1, 10);
};

const CODE_SIZE = 48;

/** The title of a part, with our name and the code of what was printed. */
export const heading = (
  pdf: Pdf,
  print: Printed,
  title: string,
  note: string,
  /** Not on what a student works on. */
  hasCode = false,
) => {
  const right = PAGE.width - MARGIN - (hasCode ? CODE_SIZE + 9 : 0);
  drawBrand(pdf, right, 34);
  const code = `${print.level ? "Test" : "Quiz"} ${testCode(print)}`;
  const small = { size: TEXT, width: 200 };
  draw(pdf, typeset(code, small), right, hasCode ? 53 : 59, "right");
  if (hasCode) {
    const more = typeset(`More practice at **${SITE}**`, {
      ...small,
      size: 9.5,
    });
    draw(pdf, more, right, 68, "right");
    drawCode(pdf, "", PAGE.width - MARGIN, 30, CODE_SIZE);
  }
  const width = WIDTH - (hasCode ? 225 : 110);
  draw(pdf, typeset(title, { size: 20, width, weight: 700 }), MARGIN, 34);
  draw(pdf, typeset(note, { size: TEXT, width }), MARGIN, 59);
};

const BLANKS: [string, number][] = [
  ["Name", 168],
  ["Grade", 38],
  ["School", 112],
  ["Score", 57],
];

/** The top of a test's first page. Gives where the questions can start. */
export const testTop = (
  pdf: Pdf,
  test: Printed,
  {
    title,
    note,
    directions,
    blanks = BLANKS,
  }: {
    title: string;
    note: string;
    directions: string[];
    blanks?: [label: string, width: number][];
  },
) => {
  heading(pdf, test, title, note);

  let x = MARGIN;
  for (const [label, width] of blanks) {
    const block = typeset(label, { size: 9.5, width: 60, weight: 600 });
    draw(pdf, block, x, 84);
    x += block.width + 5;
    pdf.line(x, 84 + block.baseline + 1, width);
    x += width + 10;
  }

  if (!directions.length) return 112;
  let y = 106;
  for (const text of directions) {
    const block = typeset(text, { size: 9, width: WIDTH - 16 });
    draw(pdf, block, MARGIN + 8, y);
    y += block.height + 3.5;
  }
  pdf.frame(MARGIN, 100, WIDTH, y - 100 + 2);
  return y + 14;
};
