import { MathProblem } from "~/api/types";
import {
  emptyInput,
  formOf,
  InputEvent,
  InputState,
  toAnswer,
  typeInto,
} from "./input";

/** One time through a list of problems. */
export interface QuizState {
  problems: MathProblem[];
  /** Whether each problem's answer is typed from right to left. */
  rightToLeft: boolean[];
  /** In practice, each answer is checked before the next problem comes. */
  checksEach: boolean;

  index: number;
  input: InputState;
  /** The letter picked in a multiple choice problem. */
  choice: string | null;
  /** The answer just checked is on the screen. */
  checking: boolean;

  answers: string[];
  /** Seconds spent on each answered problem. */
  times: number[];
  shownAt: number;
  finished: boolean;
}

export type QuizEvent =
  | { type: "input"; event: InputEvent }
  | { type: "choose"; letter: string }
  | { type: "enter"; now: number };

export const startQuiz = (
  options: Pick<QuizState, "problems" | "rightToLeft" | "checksEach">,
  now: number,
  /** From before, to go on after the last of them. */
  answers: string[] = [],
): QuizState => {
  const index = Math.min(answers.length, options.problems.length - 1);
  return {
    ...options,
    index,
    input: emptyInput(
      formOf(options.problems[index]),
      options.rightToLeft[index],
    ),
    choice: null,
    checking: false,
    answers,
    times: [],
    shownAt: now,
    finished: answers.length >= options.problems.length,
  };
};

const goOn = (state: QuizState, now: number): QuizState => {
  const index = state.index + 1;
  if (index === state.problems.length) return { ...state, finished: true };
  return {
    ...state,
    index,
    input: emptyInput(formOf(state.problems[index]), state.rightToLeft[index]),
    choice: null,
    checking: false,
    shownAt: now,
  };
};

export const quizReducer = (state: QuizState, event: QuizEvent): QuizState => {
  if (state.finished) return state;
  const problem = state.problems[state.index];
  const isChoice = problem.format === "multiplechoice";

  if (event.type === "enter") {
    if (state.checking) return goOn(state, event.now);
    const answered: QuizState = {
      ...state,
      answers: [
        ...state.answers,
        isChoice ? (state.choice ?? "") : toAnswer(state.input),
      ],
      times: [
        ...state.times,
        Math.round((event.now - state.shownAt) / 100) / 10,
      ],
    };
    return state.checksEach
      ? { ...answered, checking: true }
      : goOn(answered, event.now);
  }

  if (state.checking) return state;
  if (event.type === "choose") {
    const index = "ABCDEFG".indexOf(event.letter);
    return isChoice && index < (problem.choices?.length ?? 0)
      ? { ...state, choice: event.letter }
      : state;
  }
  return isChoice
    ? state
    : { ...state, input: typeInto(state.input, event.event, formOf(problem)) };
};
