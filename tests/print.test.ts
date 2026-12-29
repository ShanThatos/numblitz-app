import { PrintedTest, testCode } from "~/api/prints";
import { toCurves } from "~/lib/print/outlines";
import { withEquals } from "~/lib/print/page";
import { Pdf } from "~/lib/print/pdf";
import { blankLabels, keyAnswer, numberOf } from "~/lib/print/question";
import elementaryMath from "~/lib/print/samples/elementary-math.json";
import elementary from "~/lib/print/samples/elementary.json";
import math from "~/lib/print/samples/math.json";
import middle from "~/lib/print/samples/middle.json";
import { fitOnSheet, printAll, printKey, printTest } from "~/lib/print/test";
import { typeset } from "~/lib/print/typeset";

jest.mock("~/lib/clients", () => ({ supabase: {} }));

type Question = PrintedTest["questions"][number];

const question = (changes: Partial<Question> = {}): Question => ({
  name: "made_up",
  question: "$25 \\times 36$",
  choices: null,
  answer: "$900$",
  format: "number",
  units: "",
  rtl: false,
  any_form: false,
  ...changes,
});

const KINDS: (Question | undefined)[] = [
  question(),
  question({ question: "$312 \\times 48$", exact: 14976 }),
  question({
    question: "Which is larger, $\\frac{1}{4}$ or $\\frac{2}{3}$?",
    choices: ["$\\frac{1}{4}$", "$\\frac{2}{3}$"],
    answer: "B",
    format: "multiplechoice",
  }),
  question({
    question:
      "A right triangle has legs of $12$ cm and $16$ cm. How long is its hypotenuse?",
    answer: "$20$",
    units: "cm",
  }),
  question({
    question: "If $6x^2 = 24$, what is $\\sqrt{x + 2}$?",
    answer: "$\\frac{1}{2}$",
    format: "fraction",
    any_form: true,
  }),
];

const test80: PrintedTest = {
  id: "7f3a0b1c-0000-4000-8000-000000000001",
  subject: "number_sense",
  level: "middle",
  created_at: "2026-12-25T14:00:00Z",
  // Most questions of a real test are one formula.
  questions: Array.from({ length: 80 }, (_, i) => KINDS[i % 10] ?? question()),
};

test.each([
  [{ format: "fraction", units: "" }, ["(fraction)"]],
  // The question can take any form in the app, but paper asks for one.
  [
    { format: "mixed", units: "miles", any_form: true },
    ["miles", "(mixed number)"],
  ],
  [{ format: "mixed", units: "(mixed number)" }, ["(mixed number)"]],
  [
    { format: "fraction", units: "(improper fraction)" },
    ["(improper fraction)"],
  ],
  [{ format: "number", units: "(base 3)" }, ["(base 3)"]],
  [{ format: "multiplechoice" }, ["(letter)"]],
  [{ exact: 3.7 }, []],
  [{ format: "number", units: "" }, []],
] as [Partial<Question>, string[]][])(
  "names the form at the blank of %j",
  (changes, below) => {
    expect(blankLabels(question(changes)).below).toEqual(below);
  },
);

test("puts signs beside the blank", () => {
  expect(blankLabels(question({ units: "%" }))).toEqual({
    before: "",
    after: "%",
    below: [],
  });
  expect(blankLabels(question({ units: "°C" })).after).toBe("°C");
  expect(blankLabels(question({ format: "money" })).before).toBe("$");
});

test.each([
  ["$25 \\times 36$", "$25 \\times 36 =$"],
  ["$.\\overline{81}$", "$.\\overline{81} =$"],
  ["$x + 2 = 5$", "$x + 2 = 5$"],
  ["What is $2 + 2$?", "What is $2 + 2$?"],
])("ends %s as %s", (source, expected) => {
  expect(withEquals(source)).toBe(expected);
});

test("gives the range of an estimate, and the $ of money", () => {
  expect(keyAnswer(question({ exact: 1000 }))).toBe("950 to 1050");
  expect(keyAnswer(question({ answer: "$8.00$", format: "money" }))).toBe(
    "\\$$8.00$",
  );
  expect(keyAnswer(question())).toBe("$900$");
});

test("breaks lines, but not between a number and its unit", () => {
  const text = "The legs are $12$ cm and $16$ cm long.";
  const widths = Array.from({ length: 30 }, (_, i) => 60 + 5 * i);
  for (const width of widths) {
    const block = typeset(text, { width, size: 10 });
    expect(block.width).toBeLessThanOrEqual(width);
    for (const { boxes } of block.lines) {
      const first = boxes[0].box.shapes.map(({ char }) => char).join("");
      expect(first).not.toBe("cm");
    }
  }
});

test("puts a star at an estimate", () => {
  expect(numberOf(question({ exact: 3.7 }), 9)).toBe("*10.");
  expect(numberOf(question(), 10)).toBe("11.");
});

test("prints the steps after the key, or only the key without them", () => {
  const pagesOf = (file: string) => Number(/Count (\d+) /.exec(file)?.[1]);
  const step = (math: string) => ({ do: "Do this.", math: [math] });
  const withSteps = (math: string) => ({
    ...test80,
    solutions: test80.questions.map(() => [
      { steps: [step(math), step(math), step(math)] },
    ]),
  });
  const short = pagesOf(printKey(test80));
  expect(short).toBe(1);
  const long = pagesOf(printKey(withSteps("$25 \\times 4 = 100$")));
  expect(long).toBeGreaterThan(short);
  expect(pagesOf(printAll(withSteps("$25 \\times 4 = 100$")))).toBe(long + 2);
  // A step that can't be drawn doesn't cost the teacher the rest.
  const log = jest.spyOn(console, "error").mockImplementation();
  expect(pagesOf(printKey(withSteps("5 €")))).toBe(short);
  expect(log).toHaveBeenCalledTimes(80);
  log.mockRestore();
});

test("leaves questions without steps out of the solutions, and says so", () => {
  const step = { do: "Do this.", math: ["$2 + 2 = 4$"] };
  const textOf = (solutions: PrintedTest["solutions"]) => {
    const text = jest.spyOn(Pdf.prototype, "box");
    printKey({ ...test80, solutions });
    const drawn = text.mock.calls
      .map(([box]) => box.shapes.map(({ char }) => char).join(""))
      .join("");
    text.mockRestore();
    return drawn.slice(drawn.indexOf("Solutions"));
  };
  const some = textOf(
    test80.questions.map((_, i) =>
      [4, 36].includes(i) ? [{ steps: [step] }] : null,
    ),
  );
  expect(some.match(/Dothis/g)).toHaveLength(2);
  expect(some).toContain("Theotheranswersareintheanswerkey.");
  // They keep the numbers they have on the test.
  expect(some).toMatch(/5\..*37\./);
  const all = textOf(test80.questions.map(() => [{ steps: [step] }]));
  expect(all).not.toContain("Theotheranswers");
  const both = [
    { name: "Double & Half", steps: [step] },
    { name: "Regular way", steps: [step] },
  ];
  const named = textOf([both]);
  expect(named).toMatch(/Double&Half.*Dothis.*Regularway.*Dothis/);
});

test("prints a remainder question", () => {
  const style = { width: 400, size: 10 };
  expect(typeset("$22072 \\pmod 9$", style).lines).toHaveLength(1);
});

test("refuses what it can't draw, rather than leave it out", () => {
  const style = { width: 200, size: 10 };
  expect(() => typeset("5 €", style)).toThrow(/can't print/);
  expect(() => typeset("$\\begin{matrix}1\\end{matrix}$", style)).toThrow(
    /can't print/,
  );
});

test("fits a test on one sheet", () => {
  expect(printTest(test80)).toContain("/Count 2 ");
  expect(testCode(test80)).toBe("7F3A0");
  // Smaller print makes room for more long questions.
  const long = Array.from({ length: 80 }, (_, i) =>
    question(i < 25 ? KINDS[3] : {}),
  );
  expect(printTest({ ...test80, questions: long })).toContain("/Count 2 ");
});

test("never prints a number sense test on more than two pages", () => {
  // Far more than any real test: every question has four lines.
  const longest = Array.from({ length: 80 }, () =>
    question({
      question:
        "One pump can fill a pool in $12$ hours, another in $4$ hours, and a third one in $6$ hours. How many hours do all three pumps need to fill the pool together?",
      units: "(mixed number)",
      format: "mixed",
    }),
  );
  expect(printTest({ ...test80, questions: longest })).toContain("/Count 2 ");
  // It starts with the normal text, and gets smaller only if it has to.
  const sizes = [0, 20, 50, 80].map((count) => {
    const questions = longest.map((x, i) => (i < count ? x : question()));
    return fitOnSheet(questions, 190)?.fit.size ?? 0;
  });
  expect(sizes[0]).toBe(11.5);
  expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
  expect(sizes[3]).toBeGreaterThan(5);
});

test("says exactly where each part of the file is", () => {
  for (const file of [printTest(test80), printAll(test80)]) {
    // One byte for each character, or the numbers would be wrong.
    // eslint-disable-next-line no-control-regex
    expect(file).toMatch(/^[\x00-\x7f]*$/);
    const start = Number(/startxref\n(\d+)/.exec(file)?.[1]);
    expect(file.slice(start, start + 4)).toBe("xref");
    [...file.matchAll(/^(\d{10}) 00000 n $/gm)].forEach(([, at], i) => {
      const object = `${(i + 1).toString()} 0 obj\n`;
      expect(file.slice(Number(at), Number(at) + object.length)).toBe(object);
    });
    for (const [, length, text] of file.matchAll(
      /<< \/Length (\d+) >>\nstream\n([^]*?)\nendstream/g,
    ))
      expect(text).toHaveLength(Number(length));
  }
});

test("is an empty but whole file without pages' contents", () => {
  const pdf = new Pdf("Nothing");
  pdf.addPage();
  expect(pdf.toString()).toContain("/Count 1 ");
});

test.each([
  ["elementary", elementary, 80, 68],
  ["middle school", middle, 80, 71],
  ["elementary general math", elementaryMath, 50, 37],
  ["middle school general math", math, 50, 41],
])("the %s sample is whole and can be drawn", (_, sample, size, solved) => {
  const paper = sample as unknown as PrintedTest;
  expect(new Set(paper.questions.map((q) => q.question)).size).toBe(size);
  expect(paper.solutions?.filter((x) => x?.length)).toHaveLength(solved);
  // It would say here which steps can't be drawn.
  const log = jest.spyOn(console, "error").mockImplementation();
  expect(printAll(paper)).toMatch(/\/Count [78] /);
  expect(log).not.toHaveBeenCalled();
  log.mockRestore();
});

const choices = ["$7$", "$\\frac{3}{4}$", "$x + 2$", "$12$ dollars", "$-1$"];
const mathTest = (changes: Partial<Question> = {}): PrintedTest => ({
  ...test80,
  subject: "math",
  questions: Array.from({ length: 50 }, () =>
    question({ choices, answer: "B", format: "multiplechoice", ...changes }),
  ),
});

test("prints a general math test on both sides of two sheets", () => {
  const file = printTest(mathTest());
  expect(file).toContain("/Count 4 ");
  // Long choices take more lines, but none is left out.
  const long = choices.map(
    (x) => `${x} square centimeters in all of the boxes`,
  );
  expect(() => printTest(mathTest({ choices: long }))).not.toThrow();
  // One page of letters, and no solutions, because these have no steps.
  expect(printKey(mathTest())).toMatch(/\/Count 1 /);
  expect(printAll(mathTest())).toMatch(/\/Count 5 /);
});

test("prints a drawing on the test and in the solutions", () => {
  const figure: Question["figure"] = {
    about: "A right triangle with legs of 6 in and 9 in.",
    items: [
      {
        type: "outline",
        points: [
          [0, 0],
          [9, 0],
          [0, 6],
        ],
      },
      {
        type: "side",
        points: [
          [0, 0],
          [9, 0],
        ],
        text: "9 in",
      },
    ],
  };
  const drawn = mathTest();
  drawn.questions[0] = { ...drawn.questions[0], figure };
  expect(printTest(drawn).length).toBeGreaterThan(printTest(mathTest()).length);
  const steps = [{ do: "Multiply.", math: ["$6 \\times 9 = 54$"] }];
  const solved = (test: PrintedTest) =>
    printAll({ ...test, solutions: test.questions.map(() => [{ steps }]) });
  expect(solved(drawn).length).toBeGreaterThan(solved(mathTest()).length + 200);
  // A drawing that nobody can print must not be left out silently.
  drawn.questions[0].figure = {
    about: "?",
    items: [{ type: "text", at: [0, 0], text: "$\\unknown$" }],
  };
  expect(() => printTest(drawn)).toThrow();
});

test("says which test it is and when it was made, on every page", () => {
  const text = jest.spyOn(Pdf.prototype, "box");
  printTest(test80);
  const drawn = text.mock.calls
    .map(([box]) => box.shapes.map(({ char }) => char).join(""))
    .join(" ");
  text.mockRestore();
  expect(drawn.match(/created December 25, 2026/g)).toHaveLength(2);
});

test.each([
  ["number_sense", "elementary", "Elementary Test"],
  ["number_sense", "middle", "Middle School Test"],
  ["math", "elementary", "Elementary Math Test"],
  ["math", "middle", "Middle School Math Test"],
] as const)("names a %s test for %s school", (subject, level, footer) => {
  const test = {
    ...(subject === "math" ? mathTest() : test80),
    subject,
    level,
  };
  const kind = subject === "math" ? "General Math" : "Number Sense";
  const school = level === "middle" ? "Middle School" : "Elementary";
  const box = jest.spyOn(Pdf.prototype, "box");
  const file = printKey(test);
  const drawn = box.mock.calls
    .map(([{ shapes }]) => shapes.map(({ char }) => char).join(""))
    .join(" ");
  box.mockRestore();
  expect(drawn).toContain(`Answer Key ${school} ${kind} Test Score`);
  // Whoever finds the paper knows where it is from.
  expect(drawn).toContain("NumBlitz");
  expect(drawn.match(/numblitz\.app/g)?.length).toBeGreaterThan(1);
  expect(drawn).toContain(`${footer} 7F3A0, created`);
  const title = `Answer Key and Solutions, ${school} ${kind} Test 7F3A0`;
  const codes = Array.from(title, (char) =>
    char.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0"),
  );
  expect(file).toContain(`<FEFF${codes.join("")}>`);
});

test("never writes an outline that some viewers would draw wrong", () => {
  const pdf = new Pdf("Logo");
  pdf.addPage();
  const at = { x: 0, y: 0, scale: 1 };
  expect(() => {
    pdf.path("M0 0H10V10Z", at, { fill: 0 });
  }).toThrow("toCurves");
  pdf.path(toCurves("M0 0H10V10Z"), at, { fill: 0 });
  expect(pdf.toString()).toContain("0 0 m 10 0 l 10 10 l h f*");
});
