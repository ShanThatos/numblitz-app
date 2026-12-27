import { Box, layoutTex, MathFont, MathWeight } from "./latex/layout";
import { parseTex, texToPlain, texToSpeech } from "./latex/parse";

/**
 * Text with LaTeX between dollar signs and **bold** words. The explanations
 * and the problems from the server are written this way.
 */
export interface MathLine {
  /** Between two words, a line may continue on the next one. */
  words: MathPiece[][];
  speech: string;
}

export type MathPiece =
  { type: "text"; text: string; bold: boolean } | { type: "tex"; boxes: Box[] };

// Stands for a dollar sign that is money.
const DOLLAR = "\uE000";

/** Null when a formula needs KaTeX. */
const parseLine = (
  source: string,
  weight: MathWeight,
  font?: MathFont,
): MathLine | null => {
  const parts = source.replace(/\\\$/g, DOLLAR).split("$");
  if (parts.length % 2 === 0) return null;
  const words: MathPiece[][] = [[]];
  let speech = "";
  let bold = false;
  for (const [index, part] of parts.entries()) {
    if (index % 2) {
      const nodes = parseTex(part.replaceAll(DOLLAR, "\\$"));
      if (!nodes) return null;
      if (nodes.length) {
        words[words.length - 1].push({
          type: "tex",
          boxes: layoutTex(nodes, weight, undefined, font),
        });
      }
      speech += texToSpeech(nodes);
      continue;
    }
    // HTML, which only some old problems have.
    if (/[<>]|&\w+;/.test(part)) return null;
    const text = part.replaceAll(DOLLAR, "$");
    speech += text.replaceAll("**", "");
    for (const [i, word] of text.split(" ").entries()) {
      if (i) words.push([]);
      for (const [j, run] of word.split("**").entries()) {
        if (j) bold = !bold;
        if (run) {
          words[words.length - 1].push({ type: "text", text: run, bold });
        }
      }
    }
  }
  return {
    words: words.filter((word) => word.length),
    speech: speech.replace(/\s+/g, " ").trim(),
  };
};

const cache = new Map<string, MathLine | null>();

/** In the app's own font, or in another. */
export const parseMathText = (
  source: string,
  weight: MathWeight = 400,
  font?: MathFont,
) => {
  if (font) return parseLine(source, weight, font);
  const key = weight.toString() + source;
  let line = cache.get(key);
  if (line === undefined) {
    line = parseLine(source, weight);
    if (cache.size > 2000) cache.clear();
    cache.set(key, line);
  }
  return line;
};

/** As plain text, for search engines and link previews. */
export const toPlainText = (source: string) =>
  source
    .replace(/\\\$/g, DOLLAR)
    .split("$")
    .map((part, i) => {
      if (i % 2 === 0) return part.replaceAll("**", "");
      const nodes = parseTex(part.replaceAll(DOLLAR, "\\$"));
      return nodes ? texToPlain(nodes) : part;
    })
    .join("")
    .replaceAll(DOLLAR, "$")
    .replace(/\s+/g, " ")
    .trim();

const pieceWidth = (piece: MathPiece) =>
  piece.type === "text"
    ? piece.text.length * 0.56
    : piece.boxes.reduce((sum, box) => sum + box.width, 0);

/** Roughly how wide it is on one line, as a multiple of the font size. */
export const mathWidth = (source: string, weight?: MathWeight) => {
  const line = parseMathText(source, weight);
  if (!line) return source.length * 0.56;
  return line.words.reduce(
    (sum, word) =>
      sum + 0.27 + word.reduce((width, piece) => width + pieceWidth(piece), 0),
    -0.27,
  );
};

const NOTATION =
  /\{([^{}/~]*)\/([^{}]*)\}|\{([\d.]*)~(\d+)\}|\^(\w+)|_(\w+)|([a-zA-Z]{2,})|√(\d+)|([$&])/g;

const notationToTex = (source: string): string =>
  source
    .replace(
      NOTATION,
      (
        _,
        top?: string,
        bottom?: string,
        start?: string,
        repeats?: string,
        power?: string,
        base?: string,
        letters?: string,
        root?: string,
        sign?: string,
      ) => {
        if (top !== undefined && bottom !== undefined) {
          return `\\frac{${notationToTex(top)}}{${notationToTex(bottom)}}`;
        }
        if (repeats !== undefined)
          return `${start ?? ""}\\overline{${repeats}}`;
        if (power !== undefined) return `^{${power}}`;
        if (base !== undefined) return `_{${base}}`;
        if (root !== undefined) return `\\sqrt{${root}}`;
        return letters ? `\\text{${letters}}` : `\\${sign ?? ""}`;
      },
    )
    // A remainder, such as 13R1.
    .replace(/(\d)R(?=\d)/g, "$1\\text{ R}");

const OPERATION = /^[+−×÷·=<>≈≠≤≥→…-]+$/;

/** 32, x^2 or 4{2/5}, but not a word, 1st or 36s. */
const isMath = (token: string, before = "", after = "") => {
  if (OPERATION.test(token)) return true;
  const bare = token.replace(/\{[^}]*\}|\^\w+|_\w+/g, "0");
  // Capitals are Roman numerals and units, apart from a remainder: 13R1.
  if (/[A-Z]/.test(bare) && !/^\d+R\d+$/.test(bare)) return false;
  if (/^[(|]*[a-z][)|]*$/.test(bare)) {
    // "a" is also a word.
    return bare !== "a" || OPERATION.test(before) || OPERATION.test(after);
  }
  if (bare !== token && /^\w+$/.test(bare)) return true;
  return !/[a-zA-Z]{2,}|\d[a-z]\b|[“”’"]/.test(bare) && /[\d(]/.test(bare);
};

/** √(6 + √(6 + …)): one root that has everything else in it. */
const nestedRoots = (source: string): string =>
  source.replace(
    /√\((.*)\)/,
    (_, inside: string) => `\\sqrt{${nestedRoots(inside)}}`,
  );

/**
 * Turns our short notation into text with LaTeX: {3/5} is a fraction, x^2 a
 * power, 14_5 a base, and {.3~6} digits that repeat. The tiles and the search
 * use it. In prose, a number on its own stays a word.
 */
export const fromNotation = (written: string, prose = false): string => {
  if (/^√\(.*\)$/.test(written)) return `$${nestedRoots(written)}$`;
  // Lexend has only ¹, ² and ³.
  const source = written.replace(
    /[¹²³]*[⁰⁴-⁹][⁰¹²³⁴-⁹]*/g,
    (digits) => `^${digits.normalize("NFKC")}`,
  );
  // A comma or a point after a number belongs to the sentence.
  const tokens = [
    ...source.matchAll(/((?:\{[^}]*\}|\S)+?)([,.:;?!]*)(?:\s+|$)/g),
  ].map(([, text, end]) =>
    // 7! is a factorial, unless a sentence ends there.
    !prose && end.startsWith("!") && /[\d)]$/.test(text)
      ? { text: `${text}!`, end: end.slice(1) }
      : { text, end },
  );
  const parts: string[] = [];
  let formula: string[] = [];
  let end = "";
  const flush = () => {
    const joined = formula.join(" ");
    if (prose && /^[\d.][\d,.…%]*$/.test(joined)) parts.push(joined + end);
    else if (joined) {
      parts.push(`$${notationToTex(joined)}$${end}`);
    }
    formula = [];
    end = "";
  };
  tokens.forEach((token, i) => {
    const before = tokens[i - 1] as typeof token | undefined;
    const after = tokens[i + 1] as typeof token | undefined;
    // A 3-4-5 triangle: these are not minus signs.
    const isName = /^\d+(-\d+){2,}$/.test(token.text);
    if (isName || !isMath(token.text, before?.text, after?.text)) {
      flush();
      parts.push(token.text.replaceAll("$", "\\$") + token.end);
      return;
    }
    formula.push(token.text);
    end = token.end;
    if (end) flush();
  });
  flush();
  return parts.join(" ");
};
