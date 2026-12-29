import { MathProblem } from "~/api/types";

export type InputEvent =
  | { type: "digit"; value: string }
  | { type: "box"; box: number }
  | {
      type:
        | "point"
        | "sign"
        | "backspace"
        | "delete"
        | "clear"
        | "next-box"
        | "front"
        | "end"
        | "left"
        | "right"
        | "turn-around";
    }
  /** Moves to one end of what was there before the swipe, whose first touch may have pressed a key. */
  | { type: "swipe"; to: "front" | "end"; before: InputState };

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

export const boxCount = (format: MathProblem["format"]) =>
  format === "mixed" ? 3 : format === "fraction" ? 2 : 1;

export const hasPoint = (format: MathProblem["format"]) =>
  format === "decimal" || format === "money";

export const emptyInput = (
  format: MathProblem["format"],
  rightToLeft = false,
): InputState => ({
  negative: false,
  boxes: Array.from({ length: boxCount(format) }, () => ""),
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

export const typeInto = (
  state: InputState,
  event: InputEvent,
  format: MathProblem["format"],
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
      return hasPoint(format) && (selected || !text.includes("."))
        ? insert(".")
        : state;
    case "sign":
      return { ...state, negative: !state.negative };
    case "backspace":
      if (selected) return write("", 0);
      if (state.box === 0 && !text) return { ...state, negative: false };
      // Takes back the newest digit, which is after the cursor when typing
      // from right to left.
      return removeAt(
        rightToLeft && cursor < text.length ? cursor : cursor - 1,
      );
    case "delete":
      return selected ? write("", 0) : removeAt(cursor);
    case "clear":
      return emptyInput(format, rightToLeft);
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
      // Either way it goes on at the front. After the last digits come the ones before them.
      return {
        ...state,
        rightToLeft: !rightToLeft,
        cursor: 0,
        selected: false,
      };
    case "swipe":
      return typeInto(event.before, { type: event.to }, format);
  }
};

export const isEmpty = ({ boxes }: InputState) => boxes.every((box) => !box);

export const hasDigit = (text: string) => /\d/.test(text);

/** The first box that needs a number, or -1. The whole number of a mixed number can stay empty. */
export const missingBox = ({ boxes }: InputState) =>
  boxes.findIndex((box, i) => i >= boxes.length - 2 && !hasDigit(box));

/** The answer as the server writes it, such as `$-3\frac{1}{2}$`. */
export const toAnswer = ({ negative, boxes }: InputState) => {
  const sign = negative ? "-" : "";
  const fraction = boxes.slice(-2);
  if (boxes.length === 1) return `$${sign}${boxes[0]}$`;
  const whole = boxes.length === 3 ? boxes[0] : "";
  return `$${sign}${whole}\\frac{${fraction[0]}}{${fraction[1]}}$`;
};

/** Back into the boxes, to change it. Typing replaces the first one. */
export const fromAnswer = (
  answer: string,
  format: MathProblem["format"],
): InputState => {
  const [, sign = "", whole = "", top = "", bottom = ""] =
    /^\$(-?)([\d.]*)(?:\\frac\{(\d*)\}\{(\d*)\})?\$$/.exec(answer) ?? [];
  const boxes = [[whole], [top, bottom], [whole, top, bottom]][
    boxCount(format) - 1
  ];
  return goToBox({ ...emptyInput(format), negative: !!sign, boxes }, 0);
};

/** True for a skipped problem, whichever format it has. */
export const isSkipped = (answer: string | undefined) =>
  !answer || !/[A-G\d]/.test(answer);
