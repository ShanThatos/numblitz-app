import { MathProblem } from "~/api/types";

/** "any" lets the learner choose, because the question doesn't name a form. */
export type AnswerForm = MathProblem["format"] | "any";

export const formOf = ({ format, any_form: anyForm }: MathProblem) =>
  anyForm ? "any" : format;

/** One box for a number, two for a fraction and three for a mixed number. */
export type BoxCount = 1 | 2 | 3;

export type InputEvent =
  | { type: "digit"; value: string }
  | { type: "box"; box: number }
  /** Where the learner may choose the form. */
  | { type: "form"; count: BoxCount }
  | {
      type:
        | "point"
        | "sign"
        | "backspace"
        | "delete"
        | "clear"
        | "next-box"
        /** A fraction bar: what is typed goes on top. */
        | "slash"
        /** Between a whole number and its fraction. */
        | "space"
        | "front"
        | "end"
        | "left"
        | "right"
        | "turn-around";
    };

/** What is typed so far. A new answer starts from `emptyInput`. */
export interface InputState {
  negative: boolean;
  /** A mixed number has three boxes: whole number, top and bottom. */
  boxes: string[];
  box: number;
  cursor: number;
  /** The whole box is selected, so typing replaces it. */
  selected: boolean;
  /** Digits go in front of the ones before, as in tricks that start at the end. */
  rightToLeft: boolean;
}

const MAX_LENGTH = 14;

const boxCount = (form: AnswerForm): BoxCount =>
  form === "mixed" ? 3 : form === "fraction" ? 2 : 1;

export const hasPoint = (form: AnswerForm, count: number) =>
  form === "decimal" || form === "money" || (form === "any" && count === 1);

export const emptyInput = (
  form: AnswerForm,
  rightToLeft = false,
): InputState => ({
  negative: false,
  boxes: Array.from({ length: boxCount(form) }, () => ""),
  box: 0,
  cursor: 0,
  selected: false,
  rightToLeft,
});

const goToBox = (state: InputState, box: number): InputState => ({
  ...state,
  box,
  cursor: state.rightToLeft ? 0 : state.boxes[box].length,
  selected: state.boxes[box].length > 0,
});

/** Goes on with what is typed, as far as it fits. */
const changeForm = (state: InputState, count: BoxCount): InputState => {
  if (state.boxes.length === count) return state;
  const isMixed = state.boxes.length === 3;
  const [top, bottom] =
    state.boxes.length === 1 ? ["", ""] : state.boxes.slice(-2);
  const first = state.boxes.length === 2 ? "" : state.boxes[0];
  // A decimal doesn't become a part of a fraction.
  const whole = first.includes(".") ? "" : first;
  const boxes =
    count === 1
      ? [isMixed ? whole : top]
      : count === 3
        ? [whole, top, bottom]
        : [top || (bottom ? "" : whole), bottom];
  const empty = boxes.indexOf("");
  const box = empty < 0 ? boxes.length - 1 : empty;
  return {
    ...state,
    boxes,
    box,
    cursor: state.rightToLeft ? 0 : boxes[box].length,
    selected: false,
  };
};

export const typeInto = (
  state: InputState,
  event: InputEvent,
  form: AnswerForm,
): InputState => {
  const text = state.boxes[state.box];
  const { cursor, selected, rightToLeft } = state;
  const write = (next: string, nextCursor: number): InputState => ({
    ...state,
    boxes: state.boxes.map((box, i) => (i === state.box ? next : box)),
    cursor: nextCursor,
    selected: false,
  });
  const move = (nextCursor: number): InputState => ({
    ...state,
    cursor: Math.min(Math.max(nextCursor, 0), text.length),
    selected: false,
  });
  const insert = (character: string) => {
    if (selected) return write(character, rightToLeft ? 0 : 1);
    if (text.length >= MAX_LENGTH) return state;
    return write(
      text.slice(0, cursor) + character + text.slice(cursor),
      rightToLeft ? cursor : cursor + 1,
    );
  };
  const removeAt = (index: number) =>
    index < 0 || index >= text.length
      ? move(cursor)
      : write(
          text.slice(0, index) + text.slice(index + 1),
          index < cursor ? cursor - 1 : cursor,
        );

  switch (event.type) {
    case "digit":
      return insert(event.value);
    case "point":
      return hasPoint(form, state.boxes.length) &&
        (selected || !text.includes("."))
        ? insert(".")
        : state;
    case "sign":
      return { ...state, negative: !state.negative };
    case "backspace":
      if (selected) return write("", 0);
      // Takes back the newest digit, which is after the cursor when typing
      // from right to left.
      return removeAt(
        rightToLeft && cursor < text.length ? cursor : cursor - 1,
      );
    case "delete":
      return selected ? write("", 0) : removeAt(cursor);
    case "clear":
      return {
        ...emptyInput(form, rightToLeft),
        boxes: state.boxes.map(() => ""),
      };
    case "form":
      return form === "any" ? changeForm(state, event.count) : state;
    case "slash":
      if (state.boxes.length > 1)
        return state.box === state.boxes.length - 2
          ? goToBox(state, state.box + 1)
          : state;
      return form === "any" ? changeForm(state, 2) : state;
    case "space":
      if (state.boxes.length === 3 && state.box === 0) return goToBox(state, 1);
      return form === "any" && state.boxes.length === 1
        ? changeForm(state, 3)
        : state;
    case "next-box":
      return state.boxes.length === 1
        ? state
        : goToBox(state, (state.box + 1) % state.boxes.length);
    case "box":
      return event.box < state.boxes.length ? goToBox(state, event.box) : state;
    case "front":
      return move(0);
    case "end":
      return move(text.length);
    case "left":
      return move(cursor - 1);
    case "right":
      return move(cursor + 1);
    case "turn-around":
      return { ...state, rightToLeft: !rightToLeft, selected: false };
  }
};

export const isEmpty = ({ boxes }: InputState) => boxes.every((box) => !box);

/** The answer as the server writes it, such as `$-3\frac{1}{2}$`. */
export const toAnswer = ({ negative, boxes }: InputState) => {
  const sign = negative ? "-" : "";
  const fraction = boxes.slice(-2);
  if (boxes.length === 1) return `$${sign}${boxes[0]}$`;
  const whole = boxes.length === 3 ? boxes[0] : "";
  return `$${sign}${whole}\\frac{${fraction[0]}}{${fraction[1]}}$`;
};

/** True for a skipped problem, whichever format it has. */
export const isSkipped = (answer: string | undefined) =>
  !answer || !/[A-G\d]/.test(answer);
