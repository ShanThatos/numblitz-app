import { Box, layoutTex, MathWeight } from "~/lib/latex/layout";
import { parseMathText } from "~/lib/math";
import { Pdf } from "./pdf";

/** Text with formulas, broken into lines. Lengths are in points. */
export interface Block {
  lines: Line[];
  size: number;
  width: number;
  height: number;
  /** From the top to the baseline of the last line. */
  baseline: number;
}

interface Line {
  boxes: { box: Box; x: number }[];
  width: number;
  /** From the top of the block. */
  baseline: number;
}

/** A piece that stays on one line. */
interface Atom {
  box: Box;
  hasSpace: boolean;
  canBreak: boolean;
}

/** Units stay with the number before them. */
const UNIT = /^(sq|cu|cm|m|in|ft|yd)\b/;

const SPACE = 0.27;
/** How much of a line is above and below its baseline, at least. */
const ABOVE = 0.78;
const BELOW = 0.24;
const BETWEEN_LINES = 0.2;

const textBox = (text: string, weight: MathWeight) => {
  const [box] = layoutTex([{ type: "text", text }], weight, Infinity);
  // The font has no outline for it, and a test must not lack a character.
  if (box.shapes.length < text.replaceAll(" ", "").length)
    throw new Error(`can't print "${text}"`);
  return box;
};

const atomsOf = (source: string, weight: MathWeight): Atom[] => {
  const line = parseMathText(source, weight);
  if (!line) throw new Error(`can't print "${source}"`);
  return line.words.flatMap((word) => {
    const isUnit = word[0].type === "text" && UNIT.test(word[0].text);
    return word
      .flatMap((piece) =>
        piece.type === "tex"
          ? piece.boxes.map((box, i) => ({ box, isNext: i > 0 }))
          : {
              box: textBox(piece.text, piece.bold ? 700 : weight),
              isNext: false,
            },
      )
      .map(({ box, isNext }, i) => ({
        box,
        hasSpace: i === 0,
        // A long formula can go on after a sign.
        canBreak: i === 0 ? !isUnit : isNext,
      }));
  });
};

/** Each list starts a new line. What is in one list shares lines, but each item stays whole if it can. */
export const typeset = (
  source: string | string[][],
  {
    width,
    size,
    weight = 400,
  }: { width: number; size: number; weight?: MathWeight },
): Block => {
  const lines: Line[] = [];
  let boxes: Line["boxes"] = [];
  let end = 0;
  let top = 0;
  const finishLine = () => {
    const above = Math.max(ABOVE, ...boxes.map(({ box }) => box.height));
    const below = Math.max(BELOW, ...boxes.map(({ box }) => box.depth));
    lines.push({ boxes, width: end, baseline: top + above * size });
    top += (above + below + BETWEEN_LINES) * size;
    boxes = [];
    end = 0;
  };

  /** Without a space before the first one. */
  const widthOf = (atoms: Atom[]) =>
    atoms.reduce(
      (sum, { box, hasSpace }, i) =>
        sum + (box.width + (hasSpace && i ? SPACE : 0)) * size,
      0,
    );

  const place = (atoms: Atom[]) => {
    // What has to stay together, such as a number and the comma after it.
    const groups: Atom[][] = [];
    for (const atom of atoms) {
      if (atom.canBreak || !groups.length) groups.push([atom]);
      else groups[groups.length - 1].push(atom);
    }
    for (const group of groups) {
      const space = group[0].hasSpace ? SPACE * size : 0;
      if (boxes.length && end + space + widthOf(group) > width) finishLine();
      group.forEach(({ box, hasSpace }) => {
        if (hasSpace && boxes.length) end += SPACE * size;
        boxes.push({ box, x: end });
        end += box.width * size;
      });
    }
  };

  for (const items of typeof source === "string" ? [[source]] : source) {
    for (const item of items) {
      const atoms = atomsOf(item, weight);
      if (boxes.length) {
        end += SPACE * 2 * size;
        if (end + SPACE * size + widthOf(atoms) > width) finishLine();
      }
      place(atoms);
    }
    finishLine();
  }
  return {
    lines,
    size,
    width: Math.max(...lines.map((line) => line.width)),
    height: top - BETWEEN_LINES * size,
    baseline: lines[lines.length - 1].baseline,
  };
};

export const draw = (
  pdf: Pdf,
  block: Block,
  x: number,
  y: number,
  /** Lines end at `x`, or have their middle there. */
  align: "left" | "center" | "right" = "left",
) => {
  const part = { left: 0, center: 0.5, right: 1 }[align];
  for (const line of block.lines) {
    const start = x - line.width * part;
    for (const { box, x: offset } of line.boxes)
      pdf.box(box, start + offset, y + line.baseline, block.size);
  }
};
