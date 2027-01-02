import fs from "node:fs";
import { PrintedQuiz } from "~/api/prints";
import { PICTURES } from "~/components/screens/trick/pictures";
import { Pdf } from "~/lib/print/pdf";
import {
  nextCount,
  PAPER,
  QuizSize,
  SCREEN,
  setCount,
  toggleTopic,
  totalOf,
} from "~/lib/print/pick";
import { paperPicture, paperSvg } from "~/lib/print/pictures";
import {
  PaperTopic,
  printExplanations,
  printQuiz,
  printQuizAll,
  printQuizKey,
} from "~/lib/print/quiz";
import sample from "~/lib/print/samples/quiz.json";
import { topicsLine } from "~/lib/print/topicsLine";

import type { QuizTopic } from "~/api/prints";

jest.mock("~/lib/clients", () => ({ supabase: {} }));

const quiz = sample.quiz as unknown as PrintedQuiz;
const list = sample.topics as unknown as PaperTopic[];
const topics = new Map(list.map((topic) => [topic.name, topic]));

const textOf = (print: () => string) => {
  const box = jest.spyOn(Pdf.prototype, "box");
  const file = print();
  const text = box.mock.calls
    .map(([{ shapes }]) => shapes.map(({ char }) => char).join(""))
    .join(" ");
  box.mockRestore();
  return { file, text };
};

test("prints the quiz without answers, and the answers without solutions", () => {
  const paper = textOf(() => printQuiz(quiz, topics)).text;
  const key = textOf(() => printQuizKey(quiz, topics)).text;
  expect(paper).toContain("20.");
  expect(paper).not.toContain("24025");
  expect(key).toContain("24025");
  expect(key).not.toContain("Solutions");
  for (const text of [paper, key]) {
    expect(text).toContain("NumBlitz");
    expect(text).toContain("numblitz.app");
  }
});

test("names the topics, unless the problems are shuffled", () => {
  const title = "Working Together";
  const count = (shuffled: boolean) =>
    textOf(() => printQuiz({ ...quiz, shuffled }, topics)).text.split(title)
      .length;
  expect(count(false)).toBe(count(true) + 1);
});

test("prints the explanations of all topics, also in the combined file", () => {
  const { text } = textOf(() => printExplanations(quiz, topics));
  for (const { title } of list) expect(text).toContain(title);
  const all = textOf(() => printQuizAll(quiz, topics)).text;
  expect(all).toContain("Explanations");
  expect(all).toContain("24025");
});

test("still prints a quiz whose topic is gone or says something new", () => {
  jest.spyOn(console, "error").mockImplementation();
  const [first, ...others] = list;
  const odd = {
    ...first,
    lesson: {
      ...first.lesson,
      sections: [
        { ...first.lesson.sections[0], formula: ["数"] },
        ...first.lesson.sections.slice(1),
      ],
    },
  };
  const some = new Map([odd, ...others.slice(1)].map((x) => [x.name, x]));
  expect(printQuizAll(quiz, some)).toMatch(/^%PDF/);
});

test("can print every picture of the pages", () => {
  for (const name of Object.keys(PICTURES)) {
    const picture = paperPicture(name);
    expect(picture?.width).toBeGreaterThan(0);
    const pdf = new Pdf("picture");
    pdf.addPage();
    picture?.draw(pdf, 0, 0, 0.5);
  }
});

const SVGS = "content/lessons/pictures";

const files = fs.readdirSync(SVGS);
const still = files.filter(
  (file) =>
    file.endsWith(".svg") && !files.includes(file.replace(".svg", ".json")),
);

test.each(still)("can print %s", (file) => {
  const svg = fs.readFileSync(`${SVGS}/${file}`, "utf8");
  expect(svg).toMatch(/aria-label="[^"]{10,}"/);
  expect(svg).not.toMatch(/#[0-9a-f]{3}|currentColor/i);
  const { width, height, draw } = paperSvg(svg);
  expect(Math.min(width, height)).toBeGreaterThan(0);
  const pdf = new Pdf("picture");
  pdf.addPage();
  draw(pdf, 0, 0, 0.5);
});

test("prints charts", () => {
  const [first] = list;
  const charts = [
    { title: "Cubes", rows: [["$2^{3}$", "8"]] },
    { head: ["Base 10", "Base 6", "Base 2"], rows: [["7", "11", "111"]] },
  ];
  const [section, ...others] = first.lesson.sections;
  const sections = [{ ...section, charts }, ...others];
  const some = new Map(topics).set(first.name, {
    ...first,
    lesson: { ...first.lesson, sections },
  });
  const { text } = textOf(() => printExplanations(quiz, some));
  expect(text).toMatch(/Cubes/);
  expect(text).toMatch(/Base ?6/);
  expect(text).toMatch(/111/);
});

test("prints how to recognize a problem", () => {
  const [first] = list;
  const pattern = {
    numbers: [
      { text: "4", on: "a" },
      { top: { text: "2" }, bottom: { text: "5" }, on: "b" },
      { text: "×" },
      { text: "4", on: "a" },
      { top: { text: "3" }, bottom: { text: "5" }, on: "b" },
    ],
    marks: [
      { name: "a", label: "Same" },
      { name: "b", label: "Add to 1", isBelow: true },
    ],
  };
  const [section, ...others] = first.lesson.sections;
  const lesson = {
    ...first.lesson,
    sections: [{ ...section, pattern }, ...others],
  };
  const some = new Map(topics).set(first.name, { ...first, lesson });
  const { text } = textOf(() => printExplanations(quiz, some));
  expect(text).toMatch(/Same/);
  expect(text).toMatch(/Add ?to ?1/);
});

test("shortens a long list of topics", () => {
  expect(topicsLine(["Squares"])).toBe("Squares");
  expect(topicsLine(["A", "B", "C"])).toBe("A, B and C");
  expect(topicsLine(["A", "B", "C", "D"])).toBe("A, B and 2 more");
});

const pick = (names: string[], size: QuizSize, from: QuizTopic[] = []) =>
  names.reduce((now, name) => toggleTopic(now, name, size), from);

test("never picks more than 50 problems", () => {
  let picked = pick(["a", "b", "c", "d"], PAPER);
  expect(totalOf(picked)).toBe(40);
  picked = setCount(picked, "a", 15, PAPER);
  expect(totalOf(pick(["e"], PAPER, picked))).toBe(50);
  picked = setCount(picked, "b", 99, PAPER);
  expect(totalOf(picked)).toBe(50);
  expect(pick(["e"], PAPER, picked)).toBe(picked);
  expect(pick(["b"], PAPER, picked).map(({ name }) => name)).toEqual([
    "a",
    "c",
    "d",
  ]);
  expect(
    setCount(picked, "c", 0, PAPER).find(({ name }) => name === "c")?.count,
  ).toBe(1);
});

test("takes five topics at most, also on screen, with 20 problems", () => {
  const few = pick(["a", "b", "c", "d", "e"], SCREEN);
  expect([few.length, totalOf(few)]).toEqual([5, 20]);
  const fewer = setCount(few, "a", 1, SCREEN);
  expect(pick(["f"], SCREEN, fewer)).toBe(fewer);
  expect(pick(["a", "f"], SCREEN, fewer)).toHaveLength(5);
  expect(totalOf(setCount(few, "a", 99, SCREEN))).toBe(20);
});

test("counts by fives, and below five one by one", () => {
  expect([1, 4, 5, 7, 10].map((x) => nextCount(x, true, 5))).toEqual([
    2, 5, 10, 10, 15,
  ]);
  expect([2, 5, 7, 10].map((x) => nextCount(x, false, 5))).toEqual([
    1, 4, 5, 5,
  ]);
  expect([nextCount(4, true, 1), nextCount(4, false, 1)]).toEqual([5, 3]);
});

test("puts mental math in even columns, and other problems below each other", () => {
  const [mental] = list.filter(({ tab }) => tab === "mental");
  const [other] = list.filter(({ tab }) => tab !== "mental");
  const columnsOf = (name: string) => {
    const questions = Array.from({ length: 6 }, () => ({
      ...quiz.questions[0],
      name,
      question: "$12 × 11$",
    }));
    const box = jest.spyOn(Pdf.prototype, "box");
    printQuiz(
      { ...quiz, questions, topics: [{ name, count: 6 }], shuffled: false },
      topics,
    );
    const starts = box.mock.calls.filter(
      ([{ shapes }]) => shapes.map(({ char }) => char).join("") === "12×11=",
    );
    box.mockRestore();
    return new Set(starts.map(([, x]) => Math.round(x))).size;
  };
  expect(columnsOf(mental.name)).toBe(2);
  expect(columnsOf(other.name)).toBe(1);
});
