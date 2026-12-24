/**
 * Maths as a small tree, so that it can be drawn with the app's own font on
 * every platform. It is read from two notations:
 *
 * - Ours, for explanations: {3/5} is a fraction, x^2 a power, 14_5 a base,
 *   and {.3~} a digit that repeats.
 * - The part of LaTeX that the problem generator uses. Anything else gives
 *   null, and is then shown with KaTeX.
 */
export type MathNode =
  | { type: "text"; text: string }
  | { type: "over"; text: string }
  | { type: "sup"; text: string }
  | { type: "sub"; text: string }
  | { type: "frac"; top: MathNode[]; bottom: MathNode[] };

const text = (value: string): MathNode => ({ type: "text", text: value });

const NOTATION =
  /\{([^{}/~]*)\/([^{}]*)\}|\{([\d.]*)~(\d+)\}|\^(\d+|[a-z])|_(\d+)/g;

export const parseNotation = (source: string): MathNode[] => {
  const nodes: MathNode[] = [];
  let from = 0;
  for (const match of source.matchAll(NOTATION)) {
    if (match.index > from) nodes.push(text(source.slice(from, match.index)));
    from = match.index + match[0].length;
    const [, top, bottom, start, repeats, power, base] = match as (
      string | undefined
    )[];
    if (top !== undefined && bottom !== undefined) {
      nodes.push({
        type: "frac",
        top: parseNotation(top),
        bottom: parseNotation(bottom),
      });
    } else if (repeats !== undefined) {
      if (start) nodes.push(text(start));
      nodes.push({ type: "over", text: repeats });
    } else if (power !== undefined) nodes.push({ type: "sup", text: power });
    else if (base !== undefined) nodes.push({ type: "sub", text: base });
  }
  if (from < source.length) nodes.push(text(source.slice(from)));
  return nodes;
};

const SYMBOLS: Record<string, string | undefined> = {
  times: " × ",
  div: " ÷ ",
  cdot: " · ",
  dots: "…",
  ldots: "…",
  cdots: "…",
  "%": "%",
  $: "$",
  ",": " ",
  " ": " ",
};

/** The contents of the braces that open at `start`, and where they end. */
const readBraces = (source: string, start: number) => {
  if (source[start] !== "{") return null;
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}" && --depth === 0) {
      return { inside: source.slice(start + 1, i), end: i + 1 };
    }
  }
  return null;
};

const plainText = (nodes: MathNode[]) =>
  nodes.every((node) => node.type === "text")
    ? nodes.map((node) => node.text).join("")
    : null;

const parseFormula = (source: string): MathNode[] | null => {
  const nodes: MathNode[] = [];
  let line = "";
  const flush = () => {
    if (line) nodes.push(text(line));
    line = "";
  };
  let i = 0;
  while (i < source.length) {
    const char = source[i];
    if (char === "\\") {
      const name = /^\\([a-zA-Z]+|.)/.exec(source.slice(i))?.[1];
      if (!name) return null;
      i += name.length + 1;
      const symbol = SYMBOLS[name];
      if (symbol !== undefined) {
        line += symbol;
        continue;
      }
      const first = readBraces(source, i);
      if (!first) return null;
      i = first.end;
      if (name === "text") line += first.inside;
      else if (name === "overline" && /^\d+$/.test(first.inside)) {
        flush();
        nodes.push({ type: "over", text: first.inside });
      } else if (name === "frac") {
        const second = readBraces(source, i);
        const top = parseFormula(first.inside);
        const bottom = second && parseFormula(second.inside);
        if (!second || !top || !bottom) return null;
        i = second.end;
        flush();
        nodes.push({ type: "frac", top, bottom });
      } else return null;
    } else if (char === "^" || char === "_") {
      const group = readBraces(source, i + 1);
      const inside = parseFormula(group ? group.inside : (source[i + 1] ?? ""));
      const value = inside && plainText(inside);
      if (!value) return null;
      i = group ? group.end : i + 2;
      flush();
      nodes.push({ type: char === "^" ? "sup" : "sub", text: value });
    } else if (char === "{" || char === "}") return null;
    else {
      // LaTeX decides about spaces itself, so the ones in the source mean nothing.
      if (char === "-") {
        const before = line.trimEnd().at(-1);
        const signOnly = before
          ? /[(+=×÷·−,]/.test(before)
          : nodes.length === 0;
        line += signOnly ? "−" : " − ";
      } else if ("+=<>".includes(char)) line += ` ${char} `;
      else if (char === ",") line += ", ";
      else if (char !== " ") line += char;
      i++;
    }
  }
  flush();
  return nodes;
};

const tidy = (nodes: MathNode[]) => {
  const joined: MathNode[] = [];
  for (const node of nodes) {
    const last = joined.at(-1);
    if (node.type === "text" && last?.type === "text") last.text += node.text;
    else joined.push(node.type === "text" ? { ...node } : node);
  }
  for (const node of joined) {
    if (node.type === "text") node.text = node.text.replace(/ {2,}/g, " ");
  }
  return joined.filter((node) => node.type !== "text" || node.text);
};

/** Text with formulas between dollar signs, the way the server sends problems. */
export const parseLatex = (source: string): MathNode[] | null => {
  if (/[<>&]/.test(source.replace(/\$[^$]*\$/g, ""))) return null;
  const parts = source.split("$");
  if (parts.length % 2 === 0) return null;
  const nodes: MathNode[] = [];
  for (const [index, part] of parts.entries()) {
    if (index % 2 === 0) {
      if (part) nodes.push(text(part));
      continue;
    }
    const formula = parseFormula(part);
    if (!formula) return null;
    nodes.push(...formula);
  }
  return tidy(nodes);
};

/** What a screen reader says, and what lengths are measured on. */
export const toSpeech = (nodes: MathNode[]): string =>
  nodes
    .map((node) => {
      switch (node.type) {
        case "frac":
          return ` ${toSpeech(node.top)} over ${toSpeech(node.bottom)} `;
        case "sup":
          return /^\d+$/.test(node.text)
            ? ` to the power ${node.text}`
            : node.text;
        case "sub":
          return ` base ${node.text}`;
        case "over":
          return `${node.text} repeating`;
        case "text":
          return node.text;
      }
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();

/** Roughly how many digits wide it is drawn. */
export const mathWidth = (nodes: MathNode[]): number =>
  nodes.reduce((sum, node) => {
    if (node.type === "frac") {
      return (
        sum + 0.3 + 0.85 * Math.max(mathWidth(node.top), mathWidth(node.bottom))
      );
    }
    const small = node.type === "sup" || node.type === "sub";
    return sum + node.text.length * (small ? 0.62 : 1);
  }, 0);
