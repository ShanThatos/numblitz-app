import { MathProblem } from "~/api/types";
import {
  AnswerForm,
  emptyInput,
  InputEvent,
  isSkipped,
  toAnswer,
  typeInto,
} from "~/lib/quiz/input";

const KEYS: Record<string, InputEvent["type"] | undefined> = {
  "-": "sign",
  ".": "point",
  ">": "next-box",
  "<": "backspace",
  x: "delete",
  c: "clear",
  "[": "front",
  "]": "end",
  l: "left",
  r: "right",
  t: "turn-around",
  "/": "slash",
  _: "space",
};

/** Presses one key per character, and returns the answer that is submitted. */
const typeAnswer = (format: AnswerForm, keys: string, rightToLeft = false) =>
  toAnswer(
    Array.from(keys).reduce(
      (state, key) =>
        typeInto(
          state,
          { type: KEYS[key] ?? "digit", value: key } as InputEvent,
          format,
        ),
      emptyInput(format, rightToLeft),
    ),
  );

// Saved scores keep these strings, so they must look like the server's answers.
test.each<[MathProblem["format"], string, string]>([
  ["number", "42", "$42$"],
  ["number", "-42", "$-42$"],
  ["number", "42-", "$-42$"],
  ["number", "4-2-", "$42$"],
  ["decimal", "3.14", "$3.14$"],
  ["money", "12.50", "$12.50$"],
  ["fraction", "3>4", "$\\frac{3}{4}$"],
  ["fraction", "-3>4", "$-\\frac{3}{4}$"],
  ["mixed", "1>2>3", "$1\\frac{2}{3}$"],
  ["mixed", "-1>2>3", "$-1\\frac{2}{3}$"],
])("%s: typing %s submits %s", (format, keys, expected) => {
  expect(typeAnswer(format, keys)).toBe(expected);
});

test.each([
  ["backspace removes the last digit", "123<", "$12$"],
  ["backspace on an empty box does nothing", "<", "$$"],
  ["delete removes the digit after the cursor", "123[x", "$23$"],
  ["clear removes everything, sign included", "-123c", "$$"],
  ["digits go in at the cursor", "13l2", "$123$"],
  ["the cursor stops at both ends", "2lll1rrr3", "$123$"],
  ["the end key returns to the end", "12[]3", "$123$"],
  ["a whole number has no point", "4.2", "$42$"],
])("%s", (_name, keys, expected) => {
  expect(typeAnswer("number", keys)).toBe(expected);
});

test("a decimal has one point", () => {
  expect(typeAnswer("decimal", "1.2.3")).toBe("$1.23$");
});

test.each([
  ["digits go in front of the ones before", "321", "$123$"],
  ["backspace takes back the newest digit", "321<", "$23$"],
  ["clear keeps the direction", "9c21", "$12$"],
  ["turning around types on from there", "32t14", "$1423$"],
])("from right to left, %s", (_name, keys, expected) => {
  expect(typeAnswer("number", keys, true)).toBe(expected);
});

test("a two-part answer can be typed end first", () => {
  expect(typeAnswer("number", "56[21")).toBe("$2156$");
});

test("moving back to a filled box replaces its contents", () => {
  expect(typeAnswer("fraction", "3>4>5")).toBe("$\\frac{5}{4}$");
});

test("backspace in a selected box empties it", () => {
  expect(typeAnswer("fraction", "31>4><")).toBe("$\\frac{}{4}$");
});

test.each(["", "$$", "$-$", "$\\frac{}{}$", undefined])(
  "%j counts as skipped",
  (answer) => {
    expect(isSkipped(answer)).toBe(true);
  },
);
test.each(["B", "$0$", "$\\frac{1}{}$"])("%j is an answer", (answer) => {
  expect(isSkipped(answer)).toBe(false);
});

test.each([
  ["5/2", "$\\frac{5}{2}$"],
  ["2_1/2", "$2\\frac{1}{2}$"],
  ["-2_1/2", "$-2\\frac{1}{2}$"],
  ["/5>2", "$\\frac{5}{2}$"],
  [".5", "$.5$"],
  ["2.5/3>4", "$\\frac{3}{4}$"],
  ["5/2.1", "$\\frac{5}{21}$"],
])("in any form, typing %s submits %s", (keys, expected) => {
  expect(typeAnswer("any", keys)).toBe(expected);
});

test("a form that is asked for can't be changed", () => {
  expect(typeAnswer("number", "5/2")).toBe("$52$");
  expect(typeAnswer("mixed", "2_1/2")).toBe("$2\\frac{1}{2}$");
});

test("changing the form keeps what fits", () => {
  const change = (...counts: (1 | 2 | 3)[]) =>
    toAnswer(
      counts.reduce(
        (state, count) => typeInto(state, { type: "form", count }, "any"),
        typeInto(emptyInput("any"), { type: "digit", value: "5" }, "any"),
      ),
    );
  expect(change(2)).toBe("$\\frac{5}{}$");
  expect(change(3)).toBe("$5\\frac{}{}$");
  expect(change(3, 2)).toBe("$\\frac{5}{}$");
  expect(change(2, 3)).toBe("$\\frac{5}{}$");
  expect(change(2, 1)).toBe("$5$");
  expect(change(3, 1)).toBe("$5$");
});
