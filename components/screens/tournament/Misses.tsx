import { useState } from "react";
import { MissedTrick, TestReview, useMissedTricks } from "~/api/tournaments";
import { MathText } from "~/components/math/MathText";
import { ProblemText } from "~/components/math/ProblemText";
import { MarkNumber, written } from "~/components/screens/results/Review";
import { WorkedSteps } from "~/components/screens/results/WorkedSteps";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { mathWidth } from "~/lib/math";
import { useColors } from "~/lib/theme";
import {
  estimateRange,
  Miss,
  missedTrickNames,
  missesOf,
} from "~/lib/tournament";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

/** The trick in one line, or what an estimate can be. */
const helpFor = ({ exact }: Miss, trick?: MissedTrick) => {
  if (exact !== undefined) {
    const [low, high] = estimateRange(exact);
    return `Any whole number from ${low.toString()} to ${high.toString()} is right.`;
  }
  const { idea, sections } = trick?.lesson ?? { idea: "", sections: [] };
  // With more sections, there is no telling which one fits this problem.
  const formula = sections.length === 1 ? sections[0].formula?.[0] : undefined;
  return formula ?? idea;
};

const MissCard = ({ miss, trick }: { miss: Miss; trick?: MissedTrick }) => {
  const router = useRouter();
  const colors = useColors();
  const { number, mark, problem, answer, exact, steps } = miss;
  // Its own steps say more than the trick in general.
  const help = steps && exact === undefined ? "" : helpFor(miss, trick);
  const rightAnswer = written(problem, problem.answer);
  // An answer in words would leave the question only a narrow column beside it.
  const isWordy = mathWidth(rightAnswer) > 5;
  return (
    <View className="gap-2.5 rounded-[18px] border border-line bg-card px-4 pb-2 pt-3.5">
      <View className="flex-row items-center gap-3">
        <MarkNumber number={number} mark={mark} star={exact !== undefined} />
        <View className="flex-1">
          <ProblemText size={(width) => (width > 9 ? 17 : 21)} weight={700}>
            {problem.question}
          </ProblemText>
        </View>
        {!isWordy && (
          <View className="max-w-[45%] shrink-0 flex-row items-center gap-2">
            <Text className="text-[15px] text-soft">
              {exact === undefined ? "Answer" : "About"}
            </Text>
            <ProblemText size={20} weight={700} align="right">
              {rightAnswer}
            </ProblemText>
          </View>
        )}
      </View>
      {isWordy && (
        <View className="flex-row items-baseline gap-3">
          <Text className="text-[15px] text-soft">
            {exact === undefined ? "Answer" : "About"}
          </Text>
          <View className="flex-1">
            <ProblemText size={18} weight={700}>
              {rightAnswer}
            </ProblemText>
          </View>
        </View>
      )}
      {!!help && <MathText size={16}>{help}</MathText>}
      {steps && <WorkedSteps steps={steps} problem={problem.question} />}
      <View
        className={cn(
          "flex-row flex-wrap items-center justify-between gap-x-3 border-t border-line",
          trick ? "min-h-11 pt-1" : "pb-1 pt-2.5",
        )}
      >
        {mark === "skipped" ? (
          <Text className="text-[15px] text-soft">Skipped</Text>
        ) : (
          <View className="flex-row items-center gap-1.5">
            <Text className="text-[15px] text-soft">
              {problem.choices ? "You chose" : "You typed"}
            </Text>
            <ProblemText size={16} color={colors.soft}>
              {written(problem, answer)}
            </ProblemText>
          </View>
        )}
        {trick && (
          <Pressable
            role="link"
            className="ml-auto h-11 shrink flex-row items-center gap-0.5 active:opacity-60"
            onPress={() => {
              router.push(trickPath(trick));
            }}
          >
            <Text
              numberOfLines={1}
              className="shrink text-[15px] font-semibold"
            >
              {trick.title}
            </Text>
            <ChevronRight size={18} strokeWidth={2.4} color={colors.fg} />
          </Pressable>
        )}
      </View>
    </View>
  );
};

/** "Your 3 misses" */
export const missesTitle = ({ missed }: TestReview) =>
  missed === 1 ? "Your miss" : `Your ${missed.toString()} misses`;

/** Every question that cost points, with its answer and the trick that solves it. */
export function Misses({
  review,
  isShort,
}: {
  review: TestReview;
  /** Shows a few, with a button for the rest. */
  isShort?: boolean;
}) {
  const misses = missesOf(review);
  const [showsAll, setShowsAll] = useState(!isShort);
  // One more takes no more room than the button.
  const shown = showsAll || misses.length <= 6 ? misses : misses.slice(0, 5);
  const { data: tricks } = useMissedTricks(missedTrickNames(misses));
  return (
    <View className="gap-3">
      {shown.map((miss) => (
        <MissCard
          key={miss.number}
          miss={miss}
          trick={tricks?.find(({ name }) => name === miss.trick)}
        />
      ))}
      {shown.length < misses.length && (
        <Button
          look="outline"
          onPress={() => {
            setShowsAll(true);
          }}
        >
          {`See the other ${(misses.length - shown.length).toString()}`}
        </Button>
      )}
    </View>
  );
}
