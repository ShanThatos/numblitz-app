import { ReactNode } from "react";
import { AnswerTiles } from "~/components/math/AnswerTiles";
import { ArcProblem } from "~/components/math/ArcProblem";
import { MathText } from "~/components/math/MathText";
import { Text } from "~/components/ui/Text";
import useRoomyCards from "~/hooks/use-roomy-cards";
import { mathWidth } from "~/lib/math";
import { useColors } from "~/lib/theme";
import {
  LessonStep,
  pairsOf,
  parseSoFar,
  WorkedProblem,
} from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { View } from "react-native";

const Number = ({ number, small }: { number: number; small?: boolean }) => (
  <View
    className={cn(
      "items-center justify-center bg-coral",
      small
        ? "h-[26px] w-[26px] rounded-[9px]"
        : "h-[30px] w-[30px] rounded-[10px]",
    )}
  >
    <Text
      className={cn("text-ink font-bold", small && "text-[15px] leading-5")}
    >
      {number}
    </Text>
  </View>
);

const Work = ({ step, problem }: { step: LessonStep; problem: string }) => {
  const tiles = step.soFar ? parseSoFar(step.soFar) : [];
  const pairs = pairsOf(step);
  return (
    <View className="flex-1 flex-row flex-wrap justify-between gap-x-3 gap-y-2">
      <View className="shrink gap-1">
        {step.math.map((line, i) => (
          <MathText key={i} size={18} lineHeight={1.3}>
            {line}
          </MathText>
        ))}
      </View>
      {(pairs ?? !!tiles.length) && (
        <View className="ml-auto items-end justify-end gap-2">
          {pairs && <ArcProblem problem={problem} pairs={pairs} size={25} />}
          {!!tiles.length && (
            <AnswerTiles tiles={tiles} size={tiles.length > 6 ? 21 : 26} />
          )}
        </View>
      )}
    </View>
  );
};

const Answer = ({ children }: { children: string }) => {
  const colors = useColors();
  return (
    <View className="min-h-[54px] flex-row items-center justify-between gap-3 bg-strong px-4 py-2">
      <Text className="text-[17px] text-onstrong">Answer</Text>
      <View className="shrink">
        <MathText size={24} color={colors.onstrong} align="right">
          {children}
        </MathText>
      </View>
    </View>
  );
};

const Card = ({
  header,
  answer,
  children,
}: {
  header: ReactNode;
  answer: string;
  children: ReactNode[];
}) => (
  <View className="overflow-hidden rounded-[18px] border border-line bg-card">
    <View className="gap-1 bg-pale px-4 py-3">{header}</View>
    {children.map((child, i) => (
      <View key={i} className="border-t border-line px-4 py-3">
        {child}
      </View>
    ))}
    <Answer>{answer}</Answer>
  </View>
);

/** A step in words, with what it does to one problem. */
export const StepRow = ({
  number,
  step,
  problem,
  wide,
}: {
  number: number;
  step: LessonStep;
  problem: string;
  /** Puts the words and the work side by side. */
  wide?: boolean;
}) => (
  <View className="flex-row gap-3">
    <Number number={number} />
    <View className={cn("flex-1 gap-2.5", wide && "flex-row gap-5")}>
      <View className={cn("pt-[3px]", wide && "flex-1")}>
        <MathText size={17}>{step.do ?? ""}</MathText>
      </View>
      {!!step.math.length && (
        <View
          className={cn(
            "flex-row border-l-[3px] border-coral pl-3",
            wide && "flex-1",
          )}
        >
          <Work step={step} problem={problem} />
        </View>
      )}
    </View>
  </View>
);

/** Each step in words, beside what it does to one problem. */
export function StepsCard({ worked }: { worked: WorkedProblem }) {
  const { problem, given, steps, answer } = worked;
  const roomy = useRoomyCards();
  const isLong = mathWidth(problem) > 9;
  return (
    <Card
      answer={answer}
      header={
        <>
          <View
            className={
              isLong ? "gap-0.5" : "flex-row items-center justify-between gap-3"
            }
          >
            <Text className="font-bold">Example</Text>
            <View className="shrink">
              <MathText size={21}>{problem}</MathText>
            </View>
          </View>
          {!!given && <MathText size={16}>{given}</MathText>}
        </>
      }
    >
      {steps.map((step, i) => (
        <StepRow
          key={i}
          number={i + 1}
          step={step}
          problem={problem}
          wide={roomy}
        />
      ))}
    </Card>
  );
}

/** Another problem, worked out with the same steps. */
export function ExampleCard({
  worked,
}: {
  worked: WorkedProblem & { when: string };
}) {
  const { when, problem, given, steps, answer } = worked;
  return (
    <Card
      answer={answer}
      header={
        <>
          <MathText size={15}>{when}</MathText>
          <MathText size={21}>{problem}</MathText>
          {!!given && <MathText size={16}>{given}</MathText>}
        </>
      }
    >
      {steps.map((step, i) => (
        <View key={i} className="flex-row gap-3">
          <Number small number={i + 1} />
          <Work step={step} problem={problem} />
        </View>
      ))}
    </Card>
  );
}
