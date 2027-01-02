import { PrintedTest } from "~/api/prints";
import { estimateRange } from "~/lib/answers";
import { TEXT, withEquals } from "./page";
import { Pdf } from "./pdf";
import { Block, draw, typeset } from "./typeset";

export type Question = PrintedTest["questions"][number];

export const LETTERS = "ABCDEFG";
const FORMS: Partial<Record<Question["format"], string>> = {
  decimal: "(decimal)",
  fraction: "(fraction)",
  mixed: "(mixed number)",
  multiplechoice: "(letter)",
};
const SIGN = /^(%|°[CF]?)$/;
export const NAMES_FORM = /^\((?!base)/;

export const blankLabels = ({ format, units }: Question) => {
  const isSign = SIGN.test(units);
  const form = NAMES_FORM.test(units) ? "" : (FORMS[format] ?? "");
  return {
    before: format === "money" ? "$" : "",
    after: isSign ? units : "",
    below: [...new Set([isSign ? "" : units, form])].filter(Boolean),
  };
};

export const numberOf = ({ exact }: Question, i: number) =>
  `${exact === undefined ? "" : "*"}${(i + 1).toString()}.`;

export const questionLines = ({ question, choices }: Question) => [
  [withEquals(question)],
  ...(choices
    ? [choices.map((choice, i) => `**(${LETTERS[i]})** ${choice}`)]
    : []),
];

export const keyAnswer = ({ answer, format, exact }: Question) => {
  if (exact !== undefined) {
    const [low, high] = estimateRange(exact);
    return `${low.toString()} to ${high.toString()}`;
  }
  return format === "money" ? `\\$${answer}` : answer;
};

export const BLANK = 72;

export const drawBlank = (
  pdf: Pdf,
  labels: ReturnType<typeof blankLabels>,
  below: Block | null,
  right: number,
  baseline: number,
) => {
  let start = right - BLANK;
  let end = right;
  const sign = labels.before || labels.after;
  if (sign) {
    const block = typeset(sign.replace("$", "\\$"), {
      size: TEXT,
      width: BLANK,
    });
    const y = baseline - block.baseline;
    if (labels.before) {
      draw(pdf, block, start, y);
      start += block.width + 2;
    } else {
      draw(pdf, block, end, y, "right");
      end -= block.width + 2;
    }
  }
  pdf.line(start, baseline + 1, end - start);
  if (below) draw(pdf, below, right - BLANK / 2, baseline + 4, "center");
};
