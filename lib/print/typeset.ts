import {
  Box,
  layoutTex,
  LEXEND,
  MathFont,
  MathWeight,
} from "~/lib/latex/layout";
import { parseMathText } from "~/lib/math";
import GLYPHS from "./glyphs.json";
import { Pdf } from "./pdf";

export const SERIF: MathFont = {
  outlines: {
    ...GLYPHS,
    500: GLYPHS[400],
    600: GLYPHS[700],
    italic500: GLYPHS.italic400,
    italic600: GLYPHS.italic700,
  } as unknown as MathFont["outlines"],
  axis: 0.332,
  rules: { 400: 0.05, 500: 0.05, 600: 0.07, 700: 0.07 },
};

export const SANS = LEXEND;

export type Item = string | { text: string; weight: MathWeight };

export interface Block {
  lines: Line[];
  size: number;
  width: number;
  height: number;
  baseline: number;
}

interface Line {
  boxes: { box: Box; x: number }[];
  width: number;
  baseline: number;
}

interface Atom {
  box: Box;
  hasSpace: boolean;
  canBreak: boolean;
}

const UNIT = /^(sq|cu|cm|m|in|ft|yd)\b/;

const SPACE = 0.25;
const ABOVE = 0.78;
const BELOW = 0.24;
const BETWEEN_LINES = 0.2;

const textBox = (text: string, weight: MathWeight, font: MathFont): Box => {
  const [box] = layoutTex([{ type: "text", text }], weight, Infinity, font);
  if (box.shapes.length >= text.replaceAll(" ", "").length) return box;
  if (font !== SERIF) return textBox(text, weight, SERIF);
  throw new Error(`can't print "${text}"`);
};

const atomsOf = (
  source: string,
  weight: MathWeight,
  font: MathFont,
): Atom[] => {
  const line = parseMathText(source, weight, font);
  if (!line) throw new Error(`can't print "${source}"`);
  return line.words.flatMap((word) => {
    const isUnit = word[0].type === "text" && UNIT.test(word[0].text);
    return word
      .flatMap((piece) =>
        piece.type === "tex"
          ? piece.boxes.map((box, i) => ({ box, isNext: i > 0 }))
          : {
              box: textBox(piece.text, piece.bold ? 700 : weight, font),
              isNext: false,
            },
      )
      .map(({ box, isNext }, i) => ({
        box,
        hasSpace: i === 0,
        canBreak: i === 0 ? !isUnit : isNext,
      }));
  });
};

export const typeset = (
  source: string | Item[][],
  {
    width,
    size,
    weight = 400,
    gap = 2,
    font = SERIF,
  }: {
    width: number;
    size: number;
    weight?: MathWeight;
    gap?: number;
    font?: MathFont;
  },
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

  const widthOf = (atoms: Atom[]) =>
    atoms.reduce(
      (sum, { box, hasSpace }, i) =>
        sum + (box.width + (hasSpace && i ? SPACE : 0)) * size,
      0,
    );

  const place = (atoms: Atom[]) => {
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
      const atoms =
        typeof item === "string"
          ? atomsOf(item, weight, font)
          : atomsOf(item.text, item.weight, font);
      if (boxes.length) {
        end += SPACE * gap * size;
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
  align: "left" | "center" | "right" = "left",
  gray = 0,
) => {
  const part = { left: 0, center: 0.5, right: 1 }[align];
  for (const line of block.lines) {
    const start = x - line.width * part;
    for (const { box, x: offset } of line.boxes)
      pdf.box(box, start + offset, y + line.baseline, block.size, gray);
  }
};
