import { ReactNode, useState } from "react";
import { MathProblem } from "~/api/types";
import { Maths } from "~/components/math/Maths";
import { ProblemText } from "~/components/math/ProblemText";
import { Text } from "~/components/ui/Text";
import { explainMistake, wrongDigits } from "~/lib/quiz/feedback";
import { Mark } from "~/lib/quiz/grade";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";

const MARK_COLORS: Record<Mark, string> = {
  right: "bg-good",
  wrong: "bg-bad",
  skipped: "bg-skip",
};

/** The number of a problem, colored by how it went. */
export const MarkNumber = ({
  number,
  mark,
}: {
  number: number;
  mark: Mark;
}) => (
  <View
    className={cn(
      "h-[30px] min-w-[30px] items-center justify-center rounded-[9px]",
      MARK_COLORS[mark],
    )}
  >
    <Text className="text-[15px] font-bold">{number}</Text>
  </View>
);

/** An answer as text: a choice stands for its letter. */
export const written = (
  { format, choices, units }: MathProblem,
  answer: string,
) => {
  if (format === "multiplechoice") {
    const index = answer ? "ABCDEFG".indexOf(answer) : -1;
    return choices?.[index] ?? answer;
  }
  // A box that was left empty.
  const filled = answer.replace(/\{\}/g, "{\\text{?}}");
  // Units in brackets only say how to write the answer.
  return units && !units.startsWith("(") ? `${filled} ${units}` : filled;
};

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <View className="min-h-[34px] flex-row items-center justify-between gap-3">
    <Text className="text-[15px] text-soft">{label}</Text>
    <View className="shrink">{children}</View>
  </View>
);

const Digits = ({
  digits,
}: {
  digits: { text: string; isWrong?: boolean }[];
}) => (
  <View
    accessible
    aria-label={digits.map(({ text }) => text).join("")}
    className="flex-row"
  >
    {digits.map(({ text, isWrong }, i) => (
      <View
        key={i}
        className={cn("w-5 items-center rounded-md", isWrong && "bg-bad")}
      >
        <Text className="text-2xl font-bold">{text || " "}</Text>
      </View>
    ))}
  </View>
);

const Mistake = ({
  problem,
  answer,
  number,
  mark,
}: {
  problem: MathProblem;
  answer: string;
  number: number;
  mark: Mark;
}) => {
  const digits =
    mark === "wrong" && !problem.units
      ? wrongDigits(answer, problem.answer)
      : null;
  const hint = mark === "wrong" ? explainMistake(answer, problem.answer) : "";
  return (
    <View className="gap-1.5 rounded-[18px] border border-line bg-card px-4 py-3.5">
      <View className="flex-row items-center gap-2.5 pb-1">
        <MarkNumber number={number} mark={mark} />
        <View className="flex-1">
          <ProblemText size={(width) => (width > 11 ? 17 : 21)} weight={700}>
            {problem.question}
          </ProblemText>
        </View>
      </View>
      <Line label="You">
        {mark === "skipped" ? (
          <Text className="text-lg font-medium">No answer</Text>
        ) : digits ? (
          <Digits
            digits={digits.map(({ given, isWrong }) => ({
              text: given,
              isWrong,
            }))}
          />
        ) : (
          <ProblemText size={24} weight={700} align="right">
            {written(problem, answer)}
          </ProblemText>
        )}
      </Line>
      <Line label="Answer">
        {digits ? (
          <Digits digits={digits.map(({ expected }) => ({ text: expected }))} />
        ) : (
          <ProblemText size={24} weight={700} align="right">
            {written(problem, problem.answer)}
          </ProblemText>
        )}
      </Line>
      {!!hint && (
        <Maths prose size={16}>
          {hint}
        </Maths>
      )}
    </View>
  );
};

const SHOWN_AT_FIRST = 5;

interface ReviewProps {
  problems: MathProblem[];
  answers: string[];
  marks: Mark[];
  times?: number[];
}

/** The mistakes to look at, then the right answers folded away. */
export function Review({ problems, answers, marks, times }: ReviewProps) {
  const colors = useColors();
  const [showAll, setShowAll] = useState(false);
  const [showRight, setShowRight] = useState(false);
  const indexes = problems.map((_, i) => i);
  const byMark = (mark: Mark) => indexes.filter((i) => marks[i] === mark);
  const right = byMark("right");
  const mistakes = [...byMark("wrong"), ...byMark("skipped")];
  // Folding away a single card would not save any room.
  const shown =
    showAll || mistakes.length <= SHOWN_AT_FIRST + 1
      ? mistakes
      : mistakes.slice(0, SHOWN_AT_FIRST);

  return (
    <View className="gap-5">
      {!!mistakes.length && (
        <View className="gap-2.5">
          <Text role="heading" aria-level={2} className="text-xl font-bold">
            Look at these
          </Text>
          {shown.map((i) => (
            <Mistake
              key={i}
              problem={problems[i]}
              answer={answers[i] ?? ""}
              number={i + 1}
              mark={marks[i]}
            />
          ))}
          {shown.length < mistakes.length && (
            <Pressable
              role="button"
              className="h-[52px] items-center justify-center rounded-2xl border-[1.5px] border-line active:opacity-70"
              onPress={() => {
                setShowAll(true);
              }}
            >
              <Text className="font-semibold">
                See the other {mistakes.length - shown.length}
              </Text>
            </Pressable>
          )}
        </View>
      )}
      {!!right.length && (
        <View className="border-y border-line">
          <Pressable
            role="button"
            aria-expanded={showRight}
            className="h-14 flex-row items-center justify-between active:opacity-70"
            onPress={() => {
              setShowRight(!showRight);
            }}
          >
            <Text className="text-[17px] font-bold">
              {right.length} right {right.length === 1 ? "answer" : "answers"}
            </Text>
            <View className={showRight ? "rotate-180" : ""}>
              <ChevronDown size={24} color={colors.fg} />
            </View>
          </Pressable>
          {showRight &&
            right.map((i) => (
              <View
                key={i}
                className="min-h-[46px] flex-row items-center gap-2.5 border-t border-line py-1.5"
              >
                <MarkNumber number={i + 1} mark="right" />
                <View className="flex-1">
                  <ProblemText size={18}>{problems[i].question}</ProblemText>
                </View>
                <ProblemText size={18} weight={700}>
                  {written(problems[i], problems[i].answer)}
                </ProblemText>
                {times?.[i] !== undefined && (
                  <Text className="w-9 text-right text-sm text-soft">
                    {Math.round(times[i])}s
                  </Text>
                )}
              </View>
            ))}
        </View>
      )}
    </View>
  );
}
