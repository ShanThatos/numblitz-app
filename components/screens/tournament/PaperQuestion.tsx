import { Dispatch, memo } from "react";
import { MathProblem } from "~/api/types";
import { FigureView } from "~/components/math/FigureView";
import { ProblemText } from "~/components/math/ProblemText";
import { AnswerBoxes } from "~/components/screens/quiz/AnswerBoxes";
import { LETTERS } from "~/components/screens/quiz/Choices";
import { Text } from "~/components/ui/Text";
import { mathWidth, toPlainText } from "~/lib/math";
import { InputState } from "~/lib/quiz/input";
import { useColors } from "~/lib/theme";
import { askedWithChoices } from "~/lib/tournament";
import { isChoice, PaperEvent } from "~/lib/tournament/paper";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

const GAP = 6;
const CHOICE_SIZE = 17;

export type PaperProblem = MathProblem & { estimate: boolean };

interface QuestionProps {
  index: number;
  problem: PaperProblem;
  answer: string;
  /** What is typed so far. */
  draft: InputState;
  active: boolean;
  /** Whether an answer that was typed can still change. */
  canChange?: boolean;
  /** How wide the question can be. */
  width: number;
  dispatch: Dispatch<PaperEvent>;
}

const PaperChoices = ({
  index,
  problem: { choices = [] },
  answer,
  width,
  dispatch,
}: QuestionProps) => {
  const longest = Math.max(...choices.map((text) => mathWidth(text)));
  const needed = longest * CHOICE_SIZE + 48;
  const inRow = [5, 3, 2].find((n) => needed <= width / n - GAP) ?? 1;
  return (
    <View role="radiogroup" className="flex-row flex-wrap" style={{ gap: GAP }}>
      {choices.map((text, i) => {
        const letter = LETTERS[i];
        const isSelected = answer === letter;
        return (
          <Pressable
            key={letter}
            role="radio"
            aria-checked={isSelected}
            aria-label={`${letter}: ${text}`}
            onPress={() => {
              dispatch({ type: "choose", index, letter });
            }}
            className={cn(
              "min-h-11 flex-row items-center gap-1.5 rounded-xl border-2 border-blank px-1 py-1 active:opacity-60",
              isSelected && "border-tick",
            )}
            style={{ width: Math.floor(width / inRow - GAP) }}
          >
            <View
              className={cn(
                "h-7 w-7 items-center justify-center rounded-lg bg-blank",
                isSelected && "bg-strong",
              )}
            >
              <Text
                className={cn(
                  "text-[15px] font-semibold web:select-none",
                  isSelected && "text-onstrong",
                )}
              >
                {letter}
              </Text>
            </View>
            <View className="shrink">
              <ProblemText size={CHOICE_SIZE} weight={500}>
                {text}
              </ProblemText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

/** The place for the answer, or what was entered there. */
const Blank = ({
  index,
  problem,
  answer,
  draft,
  active,
  canChange,
  dispatch,
}: QuestionProps) => {
  const colors = useColors();
  // As with a pen, unless it can change.
  const entered = (
    <View
      testID="entered"
      className="min-w-[88px] items-center border-b-2 border-pen px-2 pb-0.5"
    >
      <ProblemText size={21} weight={700} color={colors.pen}>
        {answer}
      </ProblemText>
    </View>
  );
  return (
    <View className="ml-auto flex-row items-center gap-1.5">
      {problem.format === "money" && (
        <ProblemText size={19} weight={600}>
          {"\\$"}
        </ProblemText>
      )}
      {answer && canChange ? (
        <Pressable
          role="button"
          aria-label={`Change answer ${(index + 1).toString()}: ${toPlainText(answer)}`}
          className="active:opacity-60"
          onPress={() => {
            dispatch({ type: "go", index });
          }}
        >
          {entered}
        </Pressable>
      ) : answer ? (
        entered
      ) : (
        <AnswerBoxes
          state={draft}
          scale={0.5}
          active={active}
          onPaper
          onPressBox={(box) => {
            dispatch({ type: "go", index, box });
          }}
        />
      )}
      {!!problem.units && (
        <ProblemText size={15} weight={500}>
          {problem.units.replace(/^\((.*)\)$/, "$1")}
        </ProblemText>
      )}
    </View>
  );
};

/** One question of a test, with its answer beside or below it. */
export const PaperQuestion = memo(function PaperQuestion(props: QuestionProps) {
  const { index, problem, answer, active, canChange, dispatch } = props;
  const hasChoices = isChoice(problem);
  const question = (
    <ProblemText
      size={(width) => (width > 9 ? 17 : 20)}
      weight={600}
      lineHeight={1.3}
    >
      {hasChoices ? askedWithChoices(problem.question) : problem.question}
    </ProblemText>
  );
  const content = (
    <>
      <Text
        aria-label={`Question ${(index + 1).toString()}`}
        className="w-9 text-right text-[15px] leading-[34px] font-semibold"
      >
        {/* Contests put a star at the number of an estimate. */}
        {problem.estimate && "*"}
        {index + 1}.
      </Text>
      {hasChoices ? (
        <View className="flex-1 gap-1">
          <View className="min-h-[34px] justify-center">{question}</View>
          {problem.figure && (
            <View className="items-center pb-3 pt-2">
              <FigureView figure={problem.figure} centered />
            </View>
          )}
          <PaperChoices {...props} />
        </View>
      ) : (
        <View className="flex-1 flex-row flex-wrap items-start gap-x-3 gap-y-1.5">
          <View className="min-h-[34px] max-w-full justify-center">
            {question}
          </View>
          <Blank {...props} />
        </View>
      )}
    </>
  );
  const className = cn(
    "min-h-[54px] flex-row gap-2 rounded-xl py-2 pl-1.5 pr-2",
    active && "bg-pale",
    hasChoices && "pb-3",
  );
  if (hasChoices || (answer && !canChange))
    return <View className={className}>{content}</View>;
  return (
    <Pressable
      // The boxes inside are what a screen reader needs.
      accessible={false}
      tabIndex={-1}
      onPress={() => {
        dispatch({ type: "go", index });
      }}
      className={className}
    >
      {content}
    </Pressable>
  );
});
