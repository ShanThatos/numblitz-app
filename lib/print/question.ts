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
/** Signs such as %, ° and °C. */
const SIGN = /^(%|°[CF]?)$/;
/** Units in brackets say how to write the answer, except for a base. */
export const NAMES_FORM = /^\((?!base)/;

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

export const questionLines = ({ question, choices }: Question) => [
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

export const BLANK = 72;

/** The line to write an answer on, which ends at `right`, and what stands beside and below it. */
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
