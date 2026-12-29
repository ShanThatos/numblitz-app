import { MathProblem } from "~/api/types";
import useQuizSpace from "./use-quiz-space";

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/** How large a problem and its drawing can be, with the answer box still in sight. */
export default function useQuestionSize(
  { question, figure }: Pick<MathProblem, "question" | "figure">,
  /** Drawings need room on small phones. The keys stay the same from start to end. */
  anyFigure: boolean,
  /** The height of what else stands between the question and the keys. */
  taken = 0,
) {
  const { width, space, sideways, hasKeyboard, ...quizSpace } = useQuizSpace();
  const keyHeight =
    !sideways && space < 740 && anyFigure
      ? Math.min(quizSpace.keyHeight, 48)
      : quizSpace.keyHeight;
  const questionHeight =
    (hasKeyboard
      ? space - 180
      : sideways
        ? space - 60
        : space - 90 - keyHeight * 4 - 36) - taken;
  const questionWidth = (sideways ? width / 2 : Math.min(width, 1000)) - 32;
  const usualScale = clamp(
    questionHeight / 330,
    0.68,
    hasKeyboard ? 1.7 : 1.15,
  );
  const isTight = !!figure && questionHeight < 400;
  const scale = isTight ? 0.72 : usualScale;
  const lines = Math.ceil(
    (question.length * 26 * scale * 0.56) / questionWidth,
  );
  const figureHeight = isTight
    ? clamp(questionHeight - lines * 31 * scale - 74 * scale - 52, 100, 220)
    : Math.max(150, questionHeight * 0.55);
  return {
    space,
    sideways,
    hasKeyboard,
    keyHeight,
    questionWidth,
    scale,
    isTight,
    figureHeight,
  };
}
