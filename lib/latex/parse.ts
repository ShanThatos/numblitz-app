export type Kind = "ord" | "bin" | "rel" | "open" | "close" | "punct" | "inner";

export type TexNode =
  | { type: "symbol"; char: string; italic?: boolean; kind: Kind }
  | { type: "text"; text: string }
  | { type: "space"; width: number }
  | { type: "blank" }
  | { type: "group"; body: TexNode[] }
  | { type: "frac"; top: TexNode[]; bottom: TexNode[]; large: boolean }
  | { type: "binom"; top: TexNode[]; bottom: TexNode[]; large: boolean }
  | { type: "matrix"; rows: TexNode[][][] }
  | { type: "script"; base: TexNode; sup?: TexNode[]; sub?: TexNode[] }
  | { type: "delimited"; open: string; close: string; body: TexNode[] }
  | { type: "sqrt"; body: TexNode[]; index?: TexNode[] }
  | { type: "over" | "under" | "boxed" | "cancel"; body: TexNode[] }
  | { type: "marked"; body: TexNode[] };

const symbol = (char: string, kind: Kind, italic?: boolean): TexNode => ({
  type: "symbol",
  char,
  kind,
  italic,
});

const COMMANDS: Record<string, TexNode | undefined> = {
  times: symbol("×", "bin"),
  div: symbol("÷", "bin"),
  cdot: symbol("⋅", "bin"),
  pm: symbol("±", "bin"),
  dots: symbol("…", "inner"),
  ldots: symbol("…", "inner"),
  cdots: symbol("⋯", "inner"),
  to: symbol("→", "rel"),
  rightarrow: symbol("→", "rel"),
  leftarrow: symbol("←", "rel"),
  Rightarrow: symbol("⇒", "rel"),
  approx: symbol("≈", "rel"),
  le: symbol("≤", "rel"),
  leq: symbol("≤", "rel"),
  ge: symbol("≥", "rel"),
  geq: symbol("≥", "rel"),
  lt: symbol("<", "rel"),
  gt: symbol(">", "rel"),
  circ: symbol("∘", "ord"),
  pi: symbol("π", "ord", true),
  theta: symbol("θ", "ord"),
  angle: symbol("∠", "ord"),
  triangle: symbol("△", "ord"),
  equiv: symbol("≡", "rel"),
  ne: symbol("≠", "rel"),
  neq: symbol("≠", "rel"),
  "{": symbol("{", "open"),
  "}": symbol("}", "close"),
  cup: symbol("∪", "bin"),
  cap: symbol("∩", "bin"),
  emptyset: symbol("∅", "ord"),
  in: symbol("∈", "rel"),
  subset: symbol("⊂", "rel"),
  "%": symbol("%", "ord"),
  $: symbol("$", "ord"),
  "&": symbol("&", "ord"),
  ",": { type: "space", width: 0.1667 },
  ":": { type: "space", width: 0.2222 },
  ";": { type: "space", width: 0.2778 },
  " ": { type: "space", width: 0.25 },
  quad: { type: "space", width: 1 },
  qquad: { type: "space", width: 2 },
  square: { type: "blank" },
};

const KINDS: Record<string, Kind | undefined> = {
  "+": "bin",
  "−": "bin",
  "=": "rel",
  "<": "rel",
  ">": "rel",
  "(": "open",
  "[": "open",
  ")": "close",
  "]": "close",
  ",": "punct",
  ";": "punct",
  "×": "bin",
  "÷": "bin",
  "⋅": "bin",
  "…": "inner",
  "≈": "rel",
  "≤": "rel",
  "≥": "rel",
  "≡": "rel",
  "≠": "rel",
  "→": "rel",
};

const WRAPPERS: Record<string, "over" | "under" | "boxed" | "cancel"> = {
  overline: "over",
  underline: "under",
  boxed: "boxed",
  cancel: "cancel",
};

const BAR = "|";
const opensAfter = (before: TexNode | undefined) =>
  !before ||
  (before.type === "symbol" &&
    ["bin", "rel", "open", "punct"].includes(before.kind));

class Unknown extends Error {}

class Reader {
  private at = 0;
  constructor(private source: string) {}

  private skipSpaces() {
    while (this.source[this.at] === " ") this.at++;
  }

  private raw() {
    const end = this.source.indexOf("}", this.at);
    if (this.source[this.at] !== "{" || end < 0) throw new Unknown();
    const inside = this.source.slice(this.at + 1, end);
    this.at = end + 1;
    return inside;
  }

  private argument(): TexNode[] {
    this.skipSpaces();
    if (this.source[this.at] === "{") {
      this.at++;
      return this.list("}");
    }
    const node = this.atom();
    return node.type === "group" ? node.body : [node];
  }

  private command(): TexNode {
    const name = /^(?:[a-zA-Z]+|.)/.exec(this.source.slice(this.at))?.[0];
    if (!name) throw new Unknown();
    this.at += name.length;
    const known = COMMANDS[name];
    if (known) return known;
    if (name in WRAPPERS)
      return { type: WRAPPERS[name], body: this.argument() };
    switch (name) {
      case "text":
        return { type: "text", text: this.raw() };
      case "frac":
      case "dfrac":
      case "tfrac": {
        const top = this.argument();
        const bottom = this.argument();
        return { type: "frac", top, bottom, large: name === "dfrac" };
      }
      case "binom":
      case "dbinom": {
        const top = this.argument();
        const bottom = this.argument();
        return { type: "binom", top, bottom, large: name === "dbinom" };
      }
      case "begin": {
        if (this.raw() !== "pmatrix") throw new Unknown();
        const close = "\\end{pmatrix}";
        const end = this.source.indexOf(close, this.at);
        if (end < 0) throw new Unknown();
        const inside = this.source.slice(this.at, end);
        this.at = end + close.length;
        const rows = inside
          .split("\\\\")
          .map((row) => row.split("&").map((cell) => new Reader(cell).list()));
        if (rows.some((row) => row.length !== rows[0].length))
          throw new Unknown();
        return { type: "matrix", rows };
      }
      case "sqrt": {
        if (this.source[this.at] !== "[")
          return { type: "sqrt", body: this.argument() };
        this.at++;
        const index = this.list("]");
        return { type: "sqrt", index, body: this.argument() };
      }
      case "mark":
        return { type: "marked", body: this.argument() };
      case "left": {
        const open = this.source[this.at++];
        const body = this.list("\\right");
        const close = this.source[this.at++];
        if (!["()", BAR + BAR].includes(open + close)) throw new Unknown();
        return { type: "delimited", open, close, body };
      }
      default:
        throw new Unknown();
    }
  }

  private atom(): TexNode {
    const char = this.source[this.at++] as string | undefined;
    if (char === undefined) throw new Unknown();
    if (char === "\\") return this.command();
    if (char === "{") return { type: "group", body: this.list("}") };
    if (char === BAR) {
      const body = this.list(BAR);
      return { type: "delimited", open: BAR, close: BAR, body };
    }
    if ("}^_&#~$".includes(char)) throw new Unknown();
    if (/[a-zA-Z]/.test(char)) return symbol(char, "ord", true);
    if (char === ",") {
      const inNumber =
        /\d,$/.test(this.source.slice(0, this.at)) &&
        /^\d{3}(?!\d)/.test(this.source.slice(this.at));
      return symbol(char, inNumber ? "ord" : "punct");
    }
    const shown = char === "-" ? "−" : char === "·" ? "⋅" : char;
    const kind = KINDS[shown];
    if (!kind && !/[\d.:/!?'’%°]/.test(shown)) throw new Unknown();
    return symbol(shown, kind ?? "ord");
  }

  list(end = ""): TexNode[] {
    const nodes: TexNode[] = [];
    for (;;) {
      this.skipSpaces();
      if (this.at >= this.source.length) {
        if (end) throw new Unknown();
        return nodes;
      }
      const isEnd = !!end && this.source.startsWith(end, this.at);
      if (isEnd && !(end === BAR && opensAfter(nodes.at(-1)))) {
        this.at += end.length;
        return nodes;
      }
      const char = this.source[this.at];
      if (char !== "^" && char !== "_") {
        nodes.push(this.atom());
        continue;
      }
      this.at++;
      const script = this.argument();
      const base = nodes.pop() ?? { type: "group", body: [] };
      const node =
        base.type === "script" ? base : ({ type: "script", base } as const);
      nodes.push(
        char === "^" ? { ...node, sup: script } : { ...node, sub: script },
      );
    }
  }
}

const PMOD = /\\pmod\s*(?:\{([^{}]*)\}|(\d+))/g;
const FUNCTIONS = /\\(ln|log|sin|cos|tan|csc|sec|cot)(?![a-zA-Z])\s*(?=(\S?))/g;

const written = (source: string) =>
  source
    .replace(
      PMOD,
      (_, group: string | undefined, number: string) =>
        `\\;\\;(\\text{mod }${group ?? number})`,
    )
    .replace(
      FUNCTIONS,
      (_, name: string, next: string) =>
        `\\text{${name}}${/[a-zA-Z0-9\\]/.test(next) ? "\\," : ""}`,
    );

export const parseTex = (source: string): TexNode[] | null => {
  try {
    return new Reader(written(source)).list();
  } catch (error) {
    if (error instanceof Unknown) return null;
    throw error;
  }
};

const isBlank = (nodes: TexNode[]) =>
  nodes.every(({ type }) => type === "space");

const ROOTS: Record<string, string | undefined> = {
  3: "cube",
  4: "fourth",
  5: "fifth",
  6: "sixth",
};

const PAUSE = "\uE001";

const SPOKEN: Record<string, string | undefined> = {
  "⋅": "·",
  "⋯": "…",
  "∘": " degrees",
  "→": "to",
  "∠": "angle ",
  "△": "triangle ",
  θ: "theta",
  "≡": "is congruent to",
  "≠": "is not equal to",
  "∪": "union",
  "∩": "intersection",
  "∅": "the empty set",
  "∈": "is in",
  "⊂": "is a subset of",
};

export const texToSpeech = (nodes: TexNode[]): string =>
  nodes
    .map((node): string => {
      switch (node.type) {
        case "symbol": {
          const char = SPOKEN[node.char] ?? node.char;
          return ["bin", "rel"].includes(node.kind)
            ? ` ${char} `
            : node.kind === "punct"
              ? `${char} `
              : char;
        }
        case "text":
          return node.text;
        case "space":
          return " ";
        case "blank":
          return " blank ";
        case "frac":
          return ` ${texToSpeech(node.top)} over ${texToSpeech(node.bottom)} `;
        case "binom":
          return ` ${texToSpeech(node.top)} choose ${texToSpeech(node.bottom)} `;
        case "matrix":
          return ` the matrix with ${node.rows
            .map(
              (row, i) =>
                `row ${(i + 1).toString()}: ${row.map(texToSpeech).join(", ")}`,
            )
            .join("; ")}${PAUSE}`;
        case "script": {
          const base = texToSpeech([node.base]);
          const isNumber = node.base.type === "symbol" && !node.base.italic;
          const sub = node.sub
            ? ` ${isNumber ? "base" : "sub"} ${texToSpeech(node.sub)}`
            : "";
          const sup = node.sup ? texToSpeech(node.sup) : "";
          return `${base}${sub}${
            !sup || sup.includes("degrees") ? sup : ` to the power ${sup}`
          }`;
        }
        case "delimited": {
          const body = texToSpeech(node.body);
          if (node.open === BAR)
            return ` the absolute value of ${body}${node.body.length > 1 ? PAUSE : ""}`;
          return `${node.open}${body}${node.close}`;
        }
        case "sqrt": {
          const index = node.index && texToSpeech(node.index);
          const root = index ? (ROOTS[index] ?? `${index}th`) : "square";
          return ` the ${root} root of ${texToSpeech(node.body)}`;
        }
        case "under":
          return isBlank(node.body) ? "blank" : texToSpeech(node.body);
        case "over":
          return `${texToSpeech(node.body)} repeating`;
        default:
          return texToSpeech(node.body);
      }
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\bsub (\w+)C sub (\w+)/g, "$1 choose $2")
    .replace(/\bsub (\w+)P sub (\w+)/g, "$1 permute $2")
    .replace(/(^|[(=×÷+,] ?)− /g, "$1−")
    .replace(/\uE001+$/, "")
    .replace(/\uE001+/g, ",");

export const texToPlain = (nodes: TexNode[]): string =>
  nodes
    .map((node, i): string => {
      switch (node.type) {
        case "symbol": {
          const char =
            node.char === "∘" ? "°" : (SPOKEN[node.char] ?? node.char);
          if (node.char === "→") return " → ";
          return ["bin", "rel"].includes(node.kind)
            ? ` ${char} `
            : node.kind === "punct"
              ? `${char} `
              : char;
        }
        case "text":
          return node.text;
        case "space":
          return " ";
        case "blank":
          return " ___ ";
        case "frac": {
          const fraction = `${texToTerm(node.top)}/${texToTerm(node.bottom)}`;
          const before = nodes[i - 1] as TexNode | undefined;
          return before?.type === "symbol" && /\w/.test(before.char)
            ? ` ${fraction}`
            : fraction;
        }
        case "binom":
          return ` ${texToTerm(node.top)} choose ${texToTerm(node.bottom)} `;
        case "matrix":
          return `[${node.rows
            .map((row) => row.map(texToPlain).join(", "))
            .join("; ")}]`;
        case "script": {
          const isNumber = node.base.type === "symbol" && !node.base.italic;
          const sub = node.sub ? texToPlain(node.sub) : "";
          const sup = node.sup ? texToPlain(node.sup) : "";
          return `${texToPlain([node.base])}${sub && (isNumber ? ` base ${sub}` : `_${sub}`)}${
            sup &&
            (sup === "°" ? sup : `^${/^\w+$/.test(sup) ? sup : `(${sup})`}`)
          }`;
        }
        case "delimited":
          return `${node.open}${texToPlain(node.body)}${node.close}`;
        case "sqrt": {
          const index = node.index ? texToPlain(node.index) : "";
          const sign =
            { "": "√", 3: "∛", 4: "∜" }[index] ?? `${index}th root of `;
          return `${sign}${texToTerm(node.body)}`;
        }
        case "under":
          return isBlank(node.body) ? "___" : texToPlain(node.body);
        case "over":
          return `${texToPlain(node.body)} repeating`;
        default:
          return texToPlain(node.body);
      }
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/_(\w+?)([CP])_/g, "$1$2")
    .replace(/(^|[(=×÷+,] ?)− /g, "$1−");

const texToTerm = (nodes: TexNode[]) => {
  const plain = texToPlain(nodes);
  return /^[\w.!°]*$/.test(plain) ? plain : `(${plain})`;
};
