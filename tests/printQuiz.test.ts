import { PrintedQuiz } from "~/api/prints";
import { PICTURES } from "~/components/screens/trick/pictures";
import { Pdf } from "~/lib/print/pdf";
import { nextCount, setCount, toggleTopic, totalOf } from "~/lib/print/pick";
import { paperPicture } from "~/lib/print/pictures";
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

/** Everything that is written, in the order it was drawn. */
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

test("shortens a long list of topics", () => {
  expect(topicsLine(["Squares"])).toBe("Squares");
  expect(topicsLine(["A", "B", "C"])).toBe("A, B and C");
  expect(topicsLine(["A", "B", "C", "D"])).toBe("A, B and 2 more");
});

test("never picks more than 50 problems", () => {
  let picked = ["a", "b", "c", "d"].reduce(toggleTopic, []);
  expect(totalOf(picked)).toBe(40);
  picked = setCount(picked, "a", 15);
  expect(totalOf(toggleTopic(picked, "e"))).toBe(50);
  picked = setCount(picked, "b", 99);
  expect(totalOf(picked)).toBe(50);
  expect(toggleTopic(picked, "e")).toBe(picked);
  expect(toggleTopic(picked, "b").map(({ name }) => name)).toEqual([
    "a",
    "c",
    "d",
  ]);
  expect(setCount(picked, "c", 0).find(({ name }) => name === "c")?.count).toBe(
    1,
  );
});

test("takes five topics at most", () => {
  const few = ["a", "b", "c", "d", "e"].reduce<QuizTopic[]>(
    (now, name) => setCount(toggleTopic(now, name), name, 2),
    [],
  );
  expect(few).toHaveLength(5);
  expect(toggleTopic(few, "f")).toBe(few);
  expect(toggleTopic(toggleTopic(few, "a"), "f")).toHaveLength(5);
});

test("counts by fives, and below five one by one", () => {
  expect([1, 4, 5, 7, 10].map((x) => nextCount(x, true))).toEqual([
    2, 5, 10, 10, 15,
  ]);
  expect([2, 5, 7, 10].map((x) => nextCount(x, false))).toEqual([1, 4, 5, 5]);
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
