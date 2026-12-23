import { createRef } from "react";
import { act, render } from "@testing-library/react-native";
import { MathProblem } from "~/api/types";
import QuizAnswerInput, {
  QuizAnswerInputHandle,
} from "~/components/screens/quiz/components/QuizInput";
import { QuizInputEvent } from "~/components/screens/quiz/components/QuizInputEvent";
import { makeProblem } from "./problems";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const KEYS: Record<string, QuizInputEvent["type"] | undefined> = {
  "-": "sign",
  ".": "decimal",
  ">": "next",
  "<": "backspace",
  x: "delete",
  c: "clear",
  "[": "cursor-start",
  "]": "cursor-end",
  l: "cursor-left",
  r: "cursor-right",
};

/** Presses one key per character, and returns the answer that is submitted. */
const typeAnswer = async (format: MathProblem["format"], keys: string) => {
  const ref = createRef<QuizAnswerInputHandle>();
  await render(<QuizAnswerInput ref={ref} problem={makeProblem({ format })} />);
  for (const key of keys) {
    await act(() => {
      ref.current?.handleEvent({ type: KEYS[key] ?? "number", value: key });
    });
  }
  return ref.current?.getValue();
};

// The server compares nothing: these strings must equal its answers exactly.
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
])("%s: typing %s submits %s", async (format, keys, expected) => {
  expect(await typeAnswer(format, keys)).toBe(expected);
});

test.each<[string, string, string]>([
  ["backspace removes the last digit", "123<", "$12$"],
  ["backspace on an empty box does nothing", "<", "$$"],
  ["delete removes the digit after the cursor", "123[x", "$23$"],
  ["clear removes everything, sign included", "-123c", "$$"],
  ["digits go in at the cursor", "13l2", "$123$"],
  ["cursor keys stop at both ends", "2lll1rrr3", "$123$"],
  ["cursor-end returns to the end", "12[]3", "$123$"],
])("%s", async (_name, keys, expected) => {
  expect(await typeAnswer("number", keys)).toBe(expected);
});

test("moving back to a filled box replaces its contents", async () => {
  expect(await typeAnswer("fraction", "3>4>5")).toBe("$\\frac{5}{4}$");
});

test("backspace in a highlighted box empties it", async () => {
  expect(await typeAnswer("fraction", "31>4><")).toBe("$\\frac{}{4}$");
});
