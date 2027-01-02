const fs = require("node:fs");
const path = require("node:path");
require("sucrase/register/ts");
const { fromNotation, parseMathText } = require("../lib/math.ts");
const { parseTex } = require("../lib/latex/parse.ts");
const { titleCase } = require("./title-case.js");

const problems = [];
let trick = "";
const complain = (message) => problems.push(`${trick}: ${message}`);

const tex = (source, prose = false) => {
  const result = source
    .split(/(\$[^$]+\$)/)
    .map((part, i) => {
      if (i % 2) return part;
      const spaces = [/^\s/.test(part), /\s$/.test(part)].map((s) =>
        s ? " " : "",
      );
      const text = fromNotation(
        part.trim().replace(/\[(\d+)\]/g, "⟦$1⟧"),
        prose,
      );
      return text ? spaces[0] + text + spaces[1] : part;
    })
    .join("")
    .replace(/⟦/g, "\\boxed{")
    .replace(/⟧/g, "}")
    .replace(/\\frac(?=\{[^{}]*[×+−])/g, "\\dfrac");
  if (!parseMathText(result)) complain(`can't draw "${source}"`);
  return result;
};

const words = (source) => tex(source, true);

const split = (line, separator = " : ") => {
  const at = line.indexOf(separator);
  if (at < 0) {
    complain(`"${separator.trim()}" missing in "${line}"`);
    return [line, ""];
  }
  return [line.slice(0, at).trim(), line.slice(at + separator.length).trim()];
};

const PICTURES = path.join(__dirname, "../content/lessons/pictures");
const readPicture = (name) => {
  const file = path.join(PICTURES, `${name}.svg`);
  if (fs.existsSync(file))
    return fs.readFileSync(file, "utf8").replace(/\s*\n\s*/g, "");
  complain(`there is no picture "${name}"`);
};

const numbersIn = (value) => (value.match(/-?\d+(\.\d+)?/g) ?? []).length;
const readMoving = (name) => {
  const svg = readPicture(name) ?? "";
  const file = path.join(PICTURES, `${name}.json`);
  if (!fs.existsSync(file)) return complain(`there are no steps "${name}"`);
  const steps = JSON.parse(fs.readFileSync(file, "utf8"));
  const tags = new Map(
    [...svg.matchAll(/<\w+ [^>]*\bid="([^"]+)"[^>]*>/g)].map(([tag, id]) => [
      id,
      tag,
    ]),
  );
  for (const { set = {} } of steps) {
    for (const [id, attributes] of Object.entries(set)) {
      const tag = tags.get(id);
      if (!tag) complain(`"${name}" has no part "${id}"`);
      for (const [attribute, goal] of Object.entries(attributes)) {
        const [, start] =
          new RegExp(` ${attribute}="([^"]*)"`).exec(tag ?? "") ?? [];
        if (start === undefined)
          complain(`"${id}" in "${name}" needs its first "${attribute}"`);
        else if (numbersIn(start) !== numbersIn(goal))
          complain(`"${goal}" of "${id}" in "${name}" isn't like "${start}"`);
      }
    }
  }
  return {
    svg,
    steps: steps.map(({ say, ...step }) => ({
      say: say.split("\n").map(words).join("\n"),
      ...step,
    })),
  };
};

const readStep = (source, rightToLeft) => {
  const step = { math: [] };
  for (const line of source.split(" ; ").map((line) => line.trim())) {
    const written = /^([ws]) (\S+)(?: (\d+))?$/.exec(line);
    const arcs = /^arcs (.+)$/.exec(line);
    const pairs = /^pairs (.+)$/.exec(line);
    if (written) {
      const [, kind, digits, carry] = written;
      const before = step.written ?? "";
      step.written = rightToLeft ? digits + before : before + digits;
      if (kind === "w")
        step.math.push(
          `Write $\\underline{${digits}}$${carry ? `, carry $\\boxed{${carry}}$` : ""}`,
        );
    } else if (arcs) {
      step.arcs = arcs[1]
        .split(" ")
        .map((pair) => pair.split("-").map((digit) => Number(digit)));
    } else if (pairs) {
      step.pairs = pairs[1]
        .split(" ")
        .map((pair) => pair.split("-").map((part) => [...part].map(Number)));
    } else if (line) {
      step.math.push(tex(line));
    }
  }
  return step;
};

const readPart = (source) => {
  const [, on, text] = /^(?:([a-z]*):)?(.*)$/.exec(source);
  return { text, ...(on && { on }) };
};

const readPattern = (source) => ({
  numbers: source.split(" ").map((part) => {
    if (part.startsWith("^")) return { text: part.slice(1), isRaised: true };
    const [top, bottom] = part.split("/").map(readPart);
    if (!bottom) return top;
    if (/\/[a-z]*:/.test(part)) return { top, bottom };
    const { text, on } = top;
    return { top: { text }, bottom, ...(on && { on }) };
  }),
  marks: [],
});

const readMark = (source) => {
  const [where, label] = split(source);
  const found = /^([a-z]) (above|below)( >)?$/.exec(where);
  if (!found) complain(`what is "mark ${source}"?`);
  const [, name, side, arrow] = found ?? [];
  return {
    name,
    label,
    ...(side === "below" && { isBelow: true }),
    ...(arrow && { hasArrow: true }),
  };
};

const patternText = ({ numbers }) =>
  numbers
    .map(({ text, isRaised, top, bottom }) =>
      top ? `${top.text}/${bottom.text}` : isRaised ? `^${text}` : text,
    )
    .join("");

const checkPattern = ({ pattern, svg, source = "" }) => {
  const shown = patternText(pattern);
  const problem = source.replace(/[{}\s]/g, "");
  if (
    shown.endsWith("…")
      ? !problem.startsWith(shown.slice(0, -1))
      : shown !== problem
  ) {
    complain(`the pattern shows ${shown}, not ${problem}`);
  }
  if (svg) complain("a pattern and a picture are too much");
  const used = pattern.numbers
    .flatMap(({ on = "", top, bottom }) => [
      on,
      top?.on ?? "",
      bottom?.on ?? "",
    ])
    .join("");
  const names = pattern.marks.map(({ name }) => name);
  if ([...new Set(used)].sort().join() !== names.sort().join()) {
    complain(`the marks of the pattern ${shown} don't fit its numbers`);
  }
};

const checkCharts = ({ charts, canCover }) => {
  if (canCover && !charts?.[0].head)
    complain("the first chart needs a head, for covering its columns");
  for (const { head, looks, rows } of charts ?? []) {
    const lengths = [head, looks, ...rows].map((row) => row?.length);
    if (new Set(lengths.filter(Boolean)).size !== 1)
      complain(`a chart has rows of different lengths: ${lengths.join(", ")}`);
    if (canCover || rows[0]?.length === 2)
      for (const row of rows)
        checkLine(row.join(" = ").replaceAll("$ = $", " = "));
  }
};

const addTiles = (worked, rightToLeft) => {
  const steps = worked.steps.filter((step) => step.written);
  const all = steps.map((step) => step.written);
  if (rightToLeft) all.reverse();
  const total = all.join("");
  if (steps.length && total !== worked.answer.replace(/[$,]|_\{\d+\}/g, "")) {
    complain(`the steps write ${total}, not ${worked.answer}`);
  }
  const digits = (worked.problem.match(/\d/g) ?? []).length;
  for (const { arcs = [], pairs = [] } of worked.steps) {
    if ([arcs, pairs].flat(3).some((index) => !(index < digits))) {
      complain(`an arc goes to a digit that ${worked.problem} does not have`);
    }
  }
  let before = "";
  for (const step of steps) {
    const blank = "_".repeat(
      total.length - before.length - step.written.length,
    );
    const now = `[${step.written}]`;
    step.soFar = rightToLeft ? blank + now + before : before + now + blank;
    before = rightToLeft ? step.written + before : before + step.written;
    delete step.written;
  }
};

const FORMULA_KEYS = { "=": "formula", "@": "letters" };

const read = (source) => {
  const lesson = { idea: "", sections: [] };
  let section;
  let worked;
  const newSection = (label) => {
    section = { ...(label && { label }), steps: [], examples: [] };
    lesson.sections.push(section);
    worked = undefined;
  };
  const start = (line) => {
    const [problem, answer] = split(line, " ==> ");
    return { problem: tex(problem), answer: tex(answer), steps: [] };
  };
  for (const line of source.split("\n")) {
    if (!line.trim()) continue;
    const [, key, rest] = /^(\S+)\s*(.*)$/.exec(line.trim());
    if (key === ">") lesson.idea = words(rest);
    else if (key === "##") newSection(tex(rest));
    else if (key === "inside") lesson.inside = rest;
    else if (key === "id") {
      const [id, name] = split(rest);
      if (!section) complain(`"${line}" needs a "##" line above it`);
      else if (!/^[a-z0-9_]+$/.test(id)) complain(`"${id}" is no id`);
      else if (lesson.sections.some((other) => other.id === id))
        complain(`two sections have the id "${id}"`);
      else Object.assign(section, { id, name });
    } else if (key === "find") {
      (section ?? lesson).find = rest.split(",").map((part) => part.trim());
    } else {
      if (!section) newSection();
      if (key in FORMULA_KEYS) {
        const text = tex(rest, key === "@");
        (section[FORMULA_KEYS[key]] ??= []).push(
          key === "=" ? text.replaceAll("\\frac", "\\dfrac") : text,
        );
      } else if (key === "|") {
        (section.parts ??= []).push(split(rest).map((part) => tex(part)));
      } else if (key === "rtl") section.rightToLeft = true;
      else if (key === "groups") {
        section.groups = rest
          .split(" , ")
          .map((g) => split(g, " > ").map((part) => tex(part)));
      } else if (key === "picture") {
        const [name, caption] = rest.split(" : ");
        section.svg = readPicture(name);
        if (caption) section.caption = words(caption);
      } else if (key === "moving") {
        (section.learn?.at(-1) ?? section).moving = readMoving(rest);
      } else if (key === "pattern") section.pattern = readPattern(rest);
      else if (key === "mark") {
        if (section.pattern) section.pattern.marks.push(readMark(rest));
        else complain(`"${line}" needs a "pattern" line above it`);
      } else if (key === "learn") {
        (section.learn ??= []).push({ title: rest, text: [] });
      } else if (["say", "show", "box"].includes(key)) {
        const idea = section.learn?.at(-1);
        if (!idea) complain(`"${line}" needs a "learn" line above it`);
        else if (key === "say") {
          if (idea.box ?? idea.math) (idea.after ??= []).push(words(rest));
          else idea.text.push(words(rest));
        } else if (key === "show") {
          (idea.math ??= []).push(
            ...rest.split(" ; ").map((part) => tex(part)),
          );
        } else {
          const [sides, cells] = split(rest, " > ");
          const [left, top] = split(sides, " by ").map((side) =>
            side.split(" , ").map((part) => tex(part)),
          );
          idea.box = {
            top,
            left,
            cells: cells
              .split(" ; ")
              .map((row) => row.split(" , ").map((part) => tex(part))),
          };
          const { length } = idea.box.cells;
          if (
            length !== left.length ||
            idea.box.cells.some((row) => row.length !== top.length)
          ) {
            complain(`the box doesn't fit its sides: "${line}"`);
          }
        }
      } else if (key === "chart") {
        (section.charts ??= []).push({
          ...(rest && { title: rest }),
          rows: [],
        });
      } else if (key === "cover") section.canCover = true;
      else if (["head", "looks", "folded", "row"].includes(key)) {
        const chart = section.charts?.at(-1);
        if (!chart) complain(`"${line}" needs a "chart" line above it`);
        else if (key === "head") chart.head = rest.split(" > ");
        else if (key === "looks") chart.looks = rest.split(" ");
        else if (key === "folded") chart.isFolded = true;
        else
          chart.rows.push(
            ...rest
              .split(" ; ")
              .map((row) => row.split(" > ").map((cell) => tex(cell)))
              .map((row) => [
                ...row,
                ...Array((chart.looks?.length ?? row.length) - row.length).fill(
                  "",
                ),
              ]),
          );
      } else if (key === "when") (section.useWhen ??= []).push(words(rest));
      else if (key === "table") {
        const [title, rows] = split(rest);
        section.table = {
          title,
          rows: rows
            .split(" ; ")
            .map((row) => split(row, " > ").map((part) => tex(part))),
        };
      } else if (key === "tip") section.tip = words(rest);
      else if (key === "why") (section.why ??= []).push(words(rest));
      else if (key === "?") {
        worked = start(rest);
        Object.assign(section, worked);
        worked = section;
        Object.defineProperty(section, "source", {
          value: split(rest, " ==> ")[0],
        });
      } else if (key === "+") {
        const [when, example] = split(rest);
        worked = { when: words(when), ...start(example) };
        section.examples.push(worked);
      } else if (key === "given") worked.given = tex(rest);
      else if (key === "check") {
        Object.defineProperty(worked, "check", { value: rest });
      } else if (/^\d+\.$/.test(key))
        worked.steps.push({ do: words(rest), math: [] });
      else if (key === "-") {
        const step = readStep(rest, section.rightToLeft);
        const last = worked.steps.at(-1);
        if (worked === section) {
          Object.assign(last, step, { math: [...last.math, ...step.math] });
        } else worked.steps.push(step);
      } else complain(`what is "${line}"?`);
    }
  }
  return lesson;
};

class CannotTell extends Error {}

const evaluate = (nodes) => {
  let at = 0;
  const peek = () => nodes[at];
  const isChar = (...chars) =>
    peek()?.type === "symbol" && chars.includes(peek().char);

  const digitsOf = (list) => {
    if (!list.every((n) => n.type === "symbol" && /^[\d.]$/.test(n.char))) {
      throw new CannotTell();
    }
    return list.map((n) => n.char).join("");
  };

  const number = () => {
    let digits = "";
    while (at < nodes.length) {
      const node = peek();
      if (
        node.type === "symbol" &&
        /^[\d.,]$/.test(node.char) &&
        !node.italic
      ) {
        if (node.char === "," && node.kind === "punct") break;
        if (node.char !== ",") digits += node.char;
        at++;
      } else if (node.type === "under") {
        digits += digitsOf(node.body);
        at++;
      } else if (node.type === "over") {
        at++;
        const repeats = digitsOf(node.body);
        return Number(digits + repeats.repeat(20).slice(0, 30));
      } else if (
        node.type === "script" &&
        node.base.type === "symbol" &&
        /^\d$/.test(node.base.char)
      ) {
        at++;
        digits += node.base.char;
        const value = node.sub
          ? parseInt(digits, evaluate(node.sub))
          : Number(digits);
        return node.sup ? value ** evaluate(node.sup) : value;
      } else break;
    }
    if (!digits || Number.isNaN(Number(digits))) throw new CannotTell();
    return Number(digits);
  };

  const single = () => {
    const node = peek();
    if (!node) throw new CannotTell();
    if (isChar("−")) {
      at++;
      return -factor();
    }
    if (isChar("$")) {
      at++;
      return single();
    }
    if (isChar("(")) {
      at++;
      const value = sum();
      const close = peek();
      if (isChar(")")) {
        at++;
        return value;
      }
      if (close?.type === "script" && close.base.char === ")" && close.sup) {
        at++;
        return value ** evaluate(close.sup);
      }
      throw new CannotTell();
    }
    switch (node.type) {
      case "frac":
        at++;
        return evaluate(node.top) / evaluate(node.bottom);
      case "binom": {
        at++;
        const n = evaluate(node.top);
        const k = evaluate(node.bottom);
        if (!(n >= k && k >= 0 && n <= 100)) throw new CannotTell();
        const { factorial } = HELPERS;
        return factorial(n) / factorial(k) / factorial(n - k);
      }
      case "delimited": {
        at++;
        const value = evaluate(node.body);
        return node.open === "|" ? Math.abs(value) : value;
      }
      case "group":
      case "boxed":
      case "marked":
        at++;
        return evaluate(node.body);
      case "sqrt":
        at++;
        return (
          evaluate(node.body) ** (1 / (node.index ? evaluate(node.index) : 2))
        );
      case "script":
        if (/^\d$/.test(node.base.char ?? "")) return number();
        if (!node.sup) throw new CannotTell();
        at++;
        return evaluate([node.base]) ** evaluate(node.sup);
      default: {
        const value = number();
        if (peek()?.type === "frac") return value + single();
        return value;
      }
    }
  };

  const factor = () => {
    let value = single();
    while (isChar("%", "!")) {
      if (isChar("%")) value /= 100;
      else if (Number.isInteger(value) && value >= 0 && value <= 100) {
        value = HELPERS.factorial(value);
      } else throw new CannotTell();
      at++;
    }
    return value;
  };

  const product = () => {
    let value = factor();
    for (;;) {
      if (isChar("×", "⋅")) {
        at++;
        value *= factor();
      } else if (isChar("÷")) {
        at++;
        value /= factor();
      } else if (isChar("(")) value *= factor();
      else return value;
    }
  };

  const sum = () => {
    let value = product();
    for (;;) {
      if (isChar("+")) {
        at++;
        value += product();
      } else if (isChar("−")) {
        at++;
        value -= product();
      } else return value;
    }
  };

  const result = sum();
  if (at < nodes.length || !Number.isFinite(result)) throw new CannotTell();
  return result;
};

const valueOf = (nodes) => {
  try {
    return evaluate(nodes);
  } catch (error) {
    if (error instanceof CannotTell) return undefined;
    throw error;
  }
};

const close = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a));

const formulasIn = (text) =>
  text
    .replaceAll("\\$", "")
    .split("$")
    .filter((_, i) => i % 2);

const unchecked = [];

const checkLine = (line) => {
  for (const formula of formulasIn(line)) {
    const sides = [[]];
    for (const node of parseTex(formula) ?? []) {
      if (node.type === "symbol" && "=≈".includes(node.char)) sides.push([]);
      else sides.at(-1).push(node);
    }
    if (sides.length < 2) continue;
    const remainder = /^(\d+) ÷ (\d+) = (\d+)\\text\{ R\}(\d+)$/.exec(formula);
    if (remainder) {
      const [a, b, whole, rest] = remainder.slice(1).map(Number);
      if (a !== b * whole + rest || rest >= b) complain(`wrong: ${line}`);
      continue;
    }
    const values = sides.map(valueOf);
    if (values.includes(undefined)) unchecked.push(`${trick}: ${line}`);
    const known = values.filter((value) => value !== undefined);
    const tolerance = formula.includes("≈")
      ? (a, b) => Math.abs(a - b) <= 0.2 * Math.abs(a)
      : close;
    if (!known.every((value) => tolerance(known[0], value))) {
      complain(`wrong: ${line} (${known.join(", ")})`);
    }
  }
};

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const HELPERS = {
  gcd,
  factorial: (n) => (n < 2 ? 1 : n * HELPERS.factorial(n - 1)),
  lcm: (a, b) => (a * b) / gcd(a, b),
  range: (from, to, step = 1) =>
    Array.from(
      { length: Math.floor((to - from) / step) + 1 },
      (_, i) => from + i * step,
    ),
  total: (list) => list.reduce((a, b) => a + b, 0),
  divisors: (n) => HELPERS.range(1, n).filter((d) => n % d === 0),
  base: (n, b) => Number(n.toString(b)),
  from: (n, b) => parseInt(String(n), b),
  roman: (n) =>
    [
      ["M", 1000],
      ["CM", 900],
      ["D", 500],
      ["CD", 400],
      ["C", 100],
      ["XC", 90],
      ["L", 50],
      ["XL", 40],
      ["X", 10],
      ["IX", 9],
      ["V", 5],
      ["IV", 4],
      ["I", 1],
    ].reduce((text, [letters, value]) => {
      const times = Math.floor(n / value);
      n -= times * value;
      return text + letters.repeat(times);
    }, ""),
  polygonal: (s, n) => ((n * (n - 1)) / 2) * (s - 2) + n,
  mixed: (a, b, c) => a + b / c,
  expand: (a, b, c, d) =>
    [
      [a * c, "x^2"],
      [a * d + b * c, "x"],
      [b * d, ""],
    ]
      .filter(([number]) => number)
      .map(([number, letter], i) => {
        const size = Math.abs(number);
        const sign = number < 0 ? "-" : i ? "+" : "";
        return `${i ? ` ${sign} ` : sign}${size === 1 && letter ? "" : size}${letter}`;
      })
      .join(""),
};

const plain = (text) => text.replace(/[$\\]/g, "").replaceAll("\\ ", "");

const checkWorked = (worked) => {
  const { problem, steps } = worked;
  for (const step of steps) step.math.forEach(checkLine);
  const name = plain(problem);
  const isEstimate = worked.answer.includes("≈");
  const answer = worked.answer.replace(/≈\s*/, "");
  const isAnswer = (value, given) =>
    isEstimate
      ? Math.abs(given - value) <= 0.05 * Math.abs(value)
      : close(value, given);
  const answerFormula = formulasIn(answer);
  const answerValue =
    answerFormula.length === 1
      ? valueOf(parseTex(answerFormula[0]))
      : undefined;
  if (worked.check) {
    const names = Object.keys(HELPERS);
    const value = new Function(...names, `return (${worked.check});`)(
      ...Object.values(HELPERS),
    );
    const isRight =
      typeof value === "string"
        ? value === plain(answer)
        : isAnswer(value, answerValue ?? NaN);
    if (!isRight) {
      complain(`${name}: the check gives ${value}, not ${plain(answer)}`);
    }
  } else {
    const formulas = formulasIn(problem);
    const text = problem.replace(/\$[^$]*\$/g, "").trim();
    const value =
      formulas.length === 1 && !text
        ? valueOf(parseTex(formulas[0]))
        : undefined;
    if (value === undefined || answerValue === undefined) {
      complain(`${name} needs a check`);
    } else if (!isAnswer(value, answerValue)) {
      complain(`${name} is ${value}, not ${plain(answer)}`);
    }
  }
};

const FOLDER = path.join(__dirname, "../content/lessons");
const lessons = {};
for (const file of fs.readdirSync(FOLDER).sort()) {
  if (!file.endsWith(".txt")) continue;
  const parts = fs.readFileSync(path.join(FOLDER, file), "utf8").split(/^# /m);
  for (const part of parts.slice(1)) {
    const end = part.indexOf("\n");
    trick = part.slice(0, end).trim();
    const lesson = read(part.slice(end));
    if (!lesson.idea) complain("no idea");
    for (const section of lesson.sections) {
      const label = section.label ?? "";
      if (section.pattern) checkPattern(section);
      checkCharts(section);
      const titles = section.learn?.map(({ title }) => title) ?? [];
      const charts = section.charts?.map(({ title = "" }) => title) ?? [];
      const names = [
        label,
        section.name ?? "",
        section.table?.title ?? "",
        ...titles,
        ...charts,
      ];
      for (const title of names) {
        const right = titleCase(title);
        if (title !== right) complain(`"${title}" should be "${right}"`);
      }
      for (const { text, math = [], after = [] } of section.learn ?? []) {
        [...text, ...math, ...after].forEach(checkLine);
      }
      if (section.problem === undefined) {
        if (!section.charts && !section.learn)
          complain(`${label} has no worked problem`);
      } else {
        for (const worked of [section, ...section.examples]) {
          addTiles(worked, section.rightToLeft);
          checkWorked(worked);
          if (worked.steps.length !== section.steps.length) {
            complain(
              `${plain(worked.problem)}: ${worked.steps.length} steps, not ${section.steps.length}`,
            );
          }
        }
        if (section.examples.length < 2) complain(`${label}: under 2 examples`);
      }
      if (!section.examples.length) delete section.examples;
    }
    lessons[trick] = lesson;
  }
}

if (process.env.UNCHECKED) console.log(unchecked.join("\n"));
console.log(
  `${Object.keys(lessons).length} explanations, ${problems.length} problems`,
);
if (problems.length) {
  console.log(problems.join("\n"));
  process.exitCode = 1;
}

const [target, ...names] = process.argv.slice(2);
if (target?.endsWith(".sql")) {
  const rows = (names.length ? names : Object.keys(lessons)).map(
    (name) => `('${name}', $lesson$${JSON.stringify(lessons[name])}$lesson$)`,
  );
  fs.writeFileSync(
    target,
    `update public.trick_pages as page set lesson = new.lesson::jsonb
from public.mathgen_models as trick, (values
${rows.join(",\n")}
) as new (name, lesson)
where trick.name = new.name and page.model_id = trick.id;
`,
  );
} else if (target) {
  fs.writeFileSync(target, `${JSON.stringify(lessons, null, 1)}\n`);
}
