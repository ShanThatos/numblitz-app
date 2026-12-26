import { MathProblem } from "~/api/types";
import {
  emptyInput,
  InputEvent,
  InputState,
  toAnswer,
  typeInto,
} from "./input";

/** One time through a list of problems. */
export interface QuizState {
  problems: MathProblem[];
  /** Whether each problem's answer starts from right to left. */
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
): QuizState => ({
  ...options,
  index: 0,
  input: emptyInput(options.problems[0].format, options.rightToLeft[0]),
  choice: null,
  checking: false,
  answers: [],
  times: [],
  shownAt: now,
  finished: false,
});

const goOn = (state: QuizState, now: number): QuizState => {
  const index = state.index + 1;
  if (index === state.problems.length) return { ...state, finished: true };
  return {
    ...state,
    index,
    input: emptyInput(state.problems[index].format, state.rightToLeft[index]),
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
  if (isChoice) return state;
  const input = typeInto(state.input, event.event, problem.format);
  return {
    ...state,
    input,
    // A quiz is about one trick, so a direction that was chosen stays.
    rightToLeft:
      input.rightToLeft !== state.input.rightToLeft
        ? state.rightToLeft.map(() => input.rightToLeft)
        : state.rightToLeft,
  };
};
