import { MathProblem } from "~/api/types";
import { fromAnswer, toAnswer } from "~/lib/quiz/input";
import {
  changesBetween,
  PaperEvent,
  paperReducer,
  PaperState,
  startPaper,
  workedOn,
} from "~/lib/tournament/paper";
import { makeProblem } from "./problems";

const CHOICES: Partial<MathProblem> = {
  format: "multiplechoice",
  choices: ["1", "2", "3", "4", "5"],
};

const paper = (problems: Partial<MathProblem>[], answers?: string[]) =>
  startPaper(
    problems.map((problem) => makeProblem(problem)),
    answers,
  );
const run = (state: PaperState, ...events: PaperEvent[]) =>
  events.reduce(paperReducer, state);
const digits = (text: string) =>
  Array.from(text, (value): PaperEvent => ({
    type: "input",
    event: { type: "digit", value },
  }));
const ENTER: PaperEvent = { type: "enter" };
const go = (index: number, box?: number): PaperEvent => ({
  type: "go",
  index,
  box,
});

test("lets a student skip, then comes back to what was skipped", () => {
  const start = paper([{}, {}, {}]);
  const atEnd = run(start, ENTER, ENTER);
  expect(atEnd.active).toBe(2);
  const back = run(atEnd, ...digits("7"), ENTER);
  expect([back.active, back.answers]).toEqual([0, ["", "", "$7$"]]);
  const done = run(back, ...digits("1"), ENTER, ...digits("2"), ENTER);
  expect([done.active, done.answers]).toEqual([null, ["$1$", "$2$", "$7$"]]);
});

test("keeps an entered answer as it is, but not one that is still typed", () => {
  const typed = run(
    paper([{}, {}]),
    ...digits("12"),
    { type: "input", event: { type: "backspace" } },
    ...digits("5"),
  );
  expect(typed.answers[0]).toBe("");
  const entered = run(typed, ENTER);
  expect(entered.answers[0]).toBe("$15$");
  const again = run(entered, go(0), go(0, 0), ...digits("9"));
  expect([again.active, again.answers[0]]).toEqual([1, "$15$"]);
});

test("starts each question from left to right, whatever its trick", () => {
  const turned = run(
    paper([{ rtl: true }, { rtl: true }]),
    ...digits("12"),
    ENTER,
    { type: "input", event: { type: "turn-around" } },
    ...digits("12"),
    ENTER,
  );
  expect(turned.answers).toEqual(["$12$", "$21$"]);
  const next = run(
    paper([{}, {}]),
    { type: "input", event: { type: "turn-around" } },
    ...digits("12"),
    ENTER,
    ...digits("12"),
    ENTER,
  );
  expect(next.answers).toEqual(["$21$", "$12$"]);
});

test("enters what is typed when the student goes to another question", () => {
  const state = run(paper([{}, {}, {}]), ...digits("4"), go(2));
  expect([state.active, state.answers]).toEqual([2, ["$4$", "", ""]]);
  const moved = run(state, ...digits("6"), { type: "move", step: -1 });
  expect([moved.active, moved.answers]).toEqual([1, ["$4$", "", "$6$"]]);
});

test("doesn't take half a fraction or a lone sign as an answer", () => {
  const top = run(paper([{ format: "fraction" }, {}]), ...digits("3"), ENTER);
  expect([top.active, top.drafts[0]?.box]).toEqual([0, 1]);
  const away = run(top, go(1));
  expect(away.answers).toEqual(["", ""]);
  const back = run(away, go(0, 1), ...digits("4"), ENTER);
  expect(back.answers[0]).toBe("$\\frac{3}{4}$");

  const sign: PaperEvent = { type: "input", event: { type: "sign" } };
  expect(run(paper([{}, {}]), sign, ENTER)).toMatchObject({
    active: 1,
    answers: ["", ""],
  });
});

test("changes and takes back choices at any time", () => {
  const choose = (index: number, letter: string): PaperEvent => ({
    type: "choose",
    index,
    letter,
  });
  const state = run(
    paper([CHOICES, CHOICES]),
    choose(1, "A"),
    choose(0, "B"),
    choose(1, "E"),
    choose(1, "F"),
  );
  expect(state.answers).toEqual(["B", "E"]);
  expect(run(state, choose(0, "B")).answers).toEqual(["", "E"]);
  // With every question answered, the keys still work.
  expect(run(state, ENTER).active).toBe(1);
});

test("goes on after the last answer from before", () => {
  const state = paper([{}, {}, {}, {}], ["$1$", "", "$3$"]);
  expect([state.active, state.answers.length]).toEqual([3, 4]);
  expect(paper([{}, {}], ["", "$2$"]).active).toBe(0);
  expect(paper([{}], ["$2$"]).active).toBeNull();
});

test("tells which answers are new", () => {
  expect(changesBetween(["", "A", "B"], ["$1$", "A", ""])).toEqual({
    0: "$1$",
    2: "",
  });
});

test("knows which question the time went to", () => {
  const typing = run(paper([{}, {}, {}]), ...digits("1"));
  const step = (state: PaperState, ...events: PaperEvent[]) =>
    workedOn(state, run(state, ...events));
  expect(step(typing, ...digits("2"))).toBeNull();
  expect(step(typing, ENTER)).toBe(0);
  expect(step(typing, go(2))).toBe(0);

  const choices = paper([CHOICES, CHOICES, CHOICES]);
  const choose = (index: number): PaperEvent => ({
    type: "choose",
    index,
    letter: "A",
  });
  // After a choice, a student reads on.
  expect(step(run(choices, choose(0)), choose(2))).toBe(2);
  expect(step(run(choices, choose(0)), ENTER)).toBeNull();
  expect(step(choices, { type: "move", step: 1 })).toBe(0);
});

test("lets every answer of a custom quiz change", () => {
  const start = startPaper(
    [1, 2].map(() => makeProblem({})),
    ["$15$"],
    true,
  );
  expect(start.active).toBe(1);
  // The first digit replaces what was there.
  const changed = run(start, go(0), ...digits("7"), ENTER);
  expect([changed.answers, changed.active]).toEqual([["$7$", ""], 1]);
  // Looking at it changes nothing, and wiping it out takes the answer back.
  expect(run(changed, go(0), go(1)).answers).toEqual(["$7$", ""]);
  const backspace: PaperEvent = {
    type: "input",
    event: { type: "backspace" },
  };
  expect(run(changed, go(0), backspace, go(1)).answers).toEqual(["", ""]);
});

test("puts an answer back into its boxes", () => {
  for (const [answer, format] of [
    ["$-12$", "number"],
    ["$.05$", "decimal"],
    ["$\\frac{3}{4}$", "fraction"],
    ["$-2\\frac{1}{3}$", "mixed"],
  ] as const)
    expect(toAnswer(fromAnswer(answer, format))).toBe(answer);
});
