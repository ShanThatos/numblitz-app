import { MathProblem } from "~/api/types";
import {
  emptyInput,
  fromAnswer,
  InputEvent,
  InputState,
  toAnswer,
  typeInto,
} from "~/lib/quiz/input";

/**
 * A test taken as on paper: the questions can be answered in any order.
 *
 * Typed answers are for number sense, which is written with a pen: an answer stays once it is
 * entered. Choices are for general math, where any answer can still change, as in a custom quiz. The
 * server has the same rule (`withChanges` in handler.ts).
 */
export interface PaperState {
  problems: MathProblem[];
  /** Whether typed answers can change too, as in a custom quiz. */
  canChange: boolean;
  /** One for each question, empty without an answer. */
  answers: string[];
  /** Typed, but not entered yet. */
  drafts: Record<number, InputState | undefined>;
  /** The question that the keys are for. Null once nothing is left to type. */
  active: number | null;
}

export type PaperEvent =
  | { type: "input"; event: InputEvent }
  | { type: "choose"; index: number; letter: string }
  | { type: "enter" }
  | { type: "go"; index: number; box?: number }
  /** To the next question (1) or the one before (-1) that can still be answered. */
  | { type: "move"; step: 1 | -1 };

export const isChoice = ({ format }: MathProblem) =>
  format === "multiplechoice";

const canAnswer = (
  { problems, answers, canChange }: PaperState,
  index: number,
) => canChange || isChoice(problems[index]) || !answers[index];

/** The first question after this one that has no answer. After the last one it starts over. */
const nextOpen = ({ answers }: PaperState, after: number) => {
  const later = answers.findIndex((answer, i) => i > after && !answer);
  const next = later < 0 ? answers.findIndex((answer) => !answer) : later;
  return next < 0 ? null : next;
};

export const startPaper = (
  problems: MathProblem[],
  /** From before, such as after leaving the page. */
  earlier: string[] = [],
  canChange = false,
): PaperState => {
  const answers = problems.map((_, i) => earlier[i] ?? "");
  const state: PaperState = {
    problems,
    canChange,
    answers,
    drafts: {},
    active: null,
  };
  const last = answers.findLastIndex((answer) => !!answer);
  const isAllChoices = problems.every(isChoice);
  return {
    ...state,
    active: nextOpen(state, last) ?? (isAllChoices ? 0 : null),
  };
};

/** Every answer starts from left to right. Turning around is for one question only. */
export const draftOf = (
  { problems, drafts, answers }: PaperState,
  index: number,
) =>
  drafts[index] ??
  (answers[index]
    ? fromAnswer(answers[index], problems[index].format)
    : emptyInput(problems[index].format));

const withAnswer = (state: PaperState, index: number, answer: string) => ({
  ...state,
  answers: state.answers.map((old, i) => (i === index ? answer : old)),
});

const hasDigit = (text: string) => /\d/.test(text);

/** Boxes that need a number. The whole number of a mixed number can stay empty. */
const missingBox = ({ boxes }: InputState) =>
  boxes.findIndex((box, i) => i >= boxes.length - 2 && !hasDigit(box));

/** Enters what is typed, as if written with a pen. Half a fraction isn't an answer yet. */
const settle = (state: PaperState): PaperState => {
  const { active, drafts, answers } = state;
  const draft = active === null ? undefined : drafts[active];
  if (active === null || !draft) return state;
  // Only an answer that can change can be there already, and now it was wiped out.
  if (missingBox(draft) >= 0)
    return answers[active] ? withAnswer(state, active, "") : state;
  return {
    ...withAnswer(state, active, toAnswer(draft)),
    drafts: { ...drafts, [active]: undefined },
  };
};

const goTo = (state: PaperState, index: number): PaperState =>
  index === state.active || !canAnswer(state, index)
    ? state
    : { ...settle(state), active: index };

const type = (state: PaperState, event: InputEvent): PaperState => {
  const { active, problems, drafts } = state;
  if (active === null || isChoice(problems[active])) return state;
  const draft = typeInto(
    draftOf(state, active),
    event,
    problems[active].format,
  );
  return { ...state, drafts: { ...drafts, [active]: draft } };
};

export const paperReducer = (
  state: PaperState,
  event: PaperEvent,
): PaperState => {
  const { active, answers, drafts, problems } = state;
  switch (event.type) {
    case "input":
      return type(state, event.event);
    case "choose": {
      const { index, letter } = event;
      const isThere =
        "ABCDEFG".indexOf(letter) < (problems[index].choices?.length ?? 0);
      if (!isThere) return state;
      // The same choice again takes it back, because skipping can be better than a guess.
      const answer = answers[index] === letter ? "" : letter;
      return { ...withAnswer(state, index, answer), active: index };
    }
    case "enter": {
      if (active === null) return state;
      const draft = drafts[active];
      const missing = draft ? missingBox(draft) : -1;
      if (draft?.boxes.some(hasDigit) && missing >= 0)
        return type(state, { type: "box", box: missing });
      const settled = settle(state);
      return {
        ...settled,
        active:
          nextOpen(settled, active) ??
          (isChoice(problems[active]) ? active : null),
      };
    }
    case "go": {
      const next = goTo(state, event.index);
      return event.box === undefined || next.active !== event.index
        ? next
        : type(next, { type: "box", box: event.box });
    }
    case "move": {
      if (active === null) return state;
      let index = active + event.step;
      while (index in problems && !canAnswer(state, index)) index += event.step;
      return index in problems ? goTo(state, index) : state;
    }
  }
};

/** By question, counting from 0. */
export type AnswerChanges = Record<number, string>;

export const changesBetween = (
  before: string[],
  after: string[],
): AnswerChanges =>
  Object.fromEntries(
    after.flatMap((answer, i) => (answer === before[i] ? [] : [[i, answer]])),
  );

/**
 * The question that the time since the last step went to, or null if that can't be told yet: after
 * a choice, a student reads on, and the next choice says which question that was.
 */
export const workedOn = (before: PaperState, after: PaperState) => {
  const changed = after.answers.findIndex((x, i) => x !== before.answers[i]);
  if (changed >= 0) return changed;
  const { active, answers } = before;
  const isLeft = active !== after.active;
  return isLeft && active !== null && !answers[active] ? active : null;
};
