import { MathProblem } from "~/api/types";
import { isCorrectAnswer } from "~/lib/answers";
import {
  emptyInput,
  hasDigit,
  InputEvent,
  InputState,
  missingBox,
  toAnswer,
  typeInto,
} from "./input";

/** So many right in a row, without help, and somebody is ready for the quiz. */
export const READY_STREAK = 5;
/** A missed problem comes back after two others. */
const COMES_BACK_AT = 2;

/** Practice has no end: new problems are added while it goes on. */
export interface PracticeState {
  /** The first is on the screen. It is empty only while more are on their way. */
  queue: MathProblem[];
  /** Counts the problems shown, so that each is new on the screen. */
  number: number;
  input: InputState;
  /** The letter picked in a multiple choice problem. */
  choice: string | null;
  /** "shown" is the answer with how to get it, after a second miss or when asked for. */
  phase: "typing" | "right" | "shown";
  /** The wrong answer to this problem, with one try left. */
  missed: string | null;
  /** Right at the first try, in a row. */
  streak: number;
  /** Right at the first or second try. */
  solved: number;
  /** A direction that was chosen stays, as in a quiz. */
  rightToLeft?: boolean;
  startsRightToLeft: (problem: MathProblem) => boolean;
}

export type PracticeEvent =
  | { type: "input"; event: InputEvent }
  | { type: "choose"; letter: string }
  /** Checks the answer, or goes on to the next problem. */
  | { type: "enter" }
  | { type: "show" }
  | { type: "more"; problems: MathProblem[] };

const open = (state: PracticeState, queue: MathProblem[]): PracticeState => {
  const problem = queue[0] as MathProblem | undefined;
  return {
    ...state,
    queue,
    number: state.number + 1,
    input: emptyInput(
      problem?.format ?? "number",
      state.rightToLeft ?? (!!problem && state.startsRightToLeft(problem)),
    ),
    choice: null,
    phase: "typing",
    missed: null,
  };
};

export const startPractice = (
  problems: MathProblem[],
  startsRightToLeft: PracticeState["startsRightToLeft"],
): PracticeState =>
  open(
    {
      queue: [],
      number: 0,
      input: emptyInput("number"),
      choice: null,
      phase: "typing",
      missed: null,
      streak: 0,
      solved: 0,
      startsRightToLeft,
    },
    problems,
  );

/** Moves one of the same kind up, or repeats the problem itself if none is there. */
const bringBack = (problem: MathProblem, rest: MathProblem[]) => {
  const at = rest.findIndex(
    ({ name, question }, i) =>
      i >= COMES_BACK_AT &&
      name === problem.name &&
      question !== problem.question,
  );
  const others = rest.filter((_, i) => i !== at);
  others.splice(COMES_BACK_AT, 0, at < 0 ? problem : rest[at]);
  return others;
};

export const practiceReducer = (
  state: PracticeState,
  event: PracticeEvent,
): PracticeState => {
  if (event.type === "more") {
    const queue = [...state.queue, ...event.problems];
    return state.queue.length ? { ...state, queue } : open(state, queue);
  }
  if (!state.queue.length) return state;
  const [problem, ...rest] = state.queue;
  const { phase, missed } = state;

  if (phase !== "typing") {
    if (event.type !== "enter") return state;
    const needsMore = phase === "shown" || missed !== null;
    return open(state, needsMore ? bringBack(problem, rest) : rest);
  }

  const { choices, format } = problem;
  const isChoice = format === "multiplechoice";
  switch (event.type) {
    case "show":
      return { ...state, phase: "shown", streak: 0 };
    case "choose": {
      const index = "ABCDEFG".indexOf(event.letter);
      return isChoice && index < (choices?.length ?? 0)
        ? { ...state, choice: event.letter }
        : state;
    }
    case "input": {
      if (isChoice) return state;
      const input = typeInto(state.input, event.event, format);
      return {
        ...state,
        input,
        rightToLeft:
          input.rightToLeft !== state.input.rightToLeft
            ? input.rightToLeft
            : state.rightToLeft,
      };
    }
    case "enter": {
      // Pressed too early, which costs nothing.
      if (isChoice && !state.choice) return state;
      const box = isChoice ? -1 : missingBox(state.input);
      if (box >= 0) {
        return state.input.boxes.some(hasDigit)
          ? {
              ...state,
              input: typeInto(state.input, { type: "box", box }, format),
            }
          : state;
      }
      const answer = isChoice ? (state.choice ?? "") : toAnswer(state.input);
      if (isCorrectAnswer(answer, problem)) {
        return {
          ...state,
          phase: "right",
          streak: missed === null ? state.streak + 1 : 0,
          solved: state.solved + 1,
        };
      }
      // With two choices, a second try would give the answer away.
      if (missed !== null || (isChoice && (choices?.length ?? 0) < 3))
        return { ...state, phase: "shown", missed: answer, streak: 0 };
      return {
        ...state,
        missed: answer,
        streak: 0,
        choice: null,
        input: emptyInput(format, state.input.rightToLeft),
      };
    }
  }
};
