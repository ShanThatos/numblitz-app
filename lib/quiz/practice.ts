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

export const READY_STREAK = 5;
const COMES_BACK_AT = 2;

export interface PracticeState {
  queue: MathProblem[];
  number: number;
  input: InputState;
  choice: string | null;
  phase: "typing" | "right" | "shown";
  missed: string | null;
  streak: number;
  solved: number;
  rightToLeft?: boolean;
  startsRightToLeft: (problem: MathProblem) => boolean;
}

export type PracticeEvent =
  | { type: "input"; event: InputEvent }
  | { type: "choose"; letter: string }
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
