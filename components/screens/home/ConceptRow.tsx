import { DONE_SCORE } from "~/api/scores";
import { prefetchTrick, TrickSummary } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { DoneMark } from "~/components/ui/DoneMark";
import { Text } from "~/components/ui/Text";
import { BestScores } from "~/lib/quiz/deviceScores";
import { useColors } from "~/lib/theme";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

/** A concept's name and what its page has. An example alone wouldn't say it. */
const ConceptRow = ({
  concept,
  score,
  large,
}: {
  concept: TrickSummary;
  score?: number;
  large?: boolean;
}) => {
  const colors = useColors();
  const status =
    score === undefined
      ? ""
      : score >= DONE_SCORE
        ? ", done"
        : `, best score ${score.toFixed(0)}%`;
  const prefetch = () => {
    prefetchTrick(concept.name);
  };
  return (
    <Link href={trickPath(concept)} asChild>
      <Pressable
        aria-label={concept.title + status}
        onPressIn={prefetch}
        onHoverIn={prefetch}
        className={cn(
          "grow flex-row items-center gap-2 rounded-[14px] border-[1.5px] border-line bg-card pr-2 active:scale-[0.98] active:opacity-70 web:transition web:duration-150 web:hover:opacity-80",
          large ? "min-h-[76px] py-2.5 pl-4" : "min-h-[58px] py-2 pl-3",
        )}
      >
        <View className="flex-1 gap-0.5">
          <Text className="leading-5 font-semibold">{concept.title}</Text>
          {!!concept.inside && (
            <Text className="text-sm leading-[18px] text-soft">
              {concept.inside}
            </Text>
          )}
        </View>
        {large && (
          <View className="max-w-[45%]">
            <Maths size={16} weight={700} align="right">
              {concept.example}
            </Maths>
          </View>
        )}
        <DoneMark score={score} size={large ? 24 : 20} />
        <ChevronRight size={18} strokeWidth={2.4} color={colors.soft} />
      </Pressable>
    </Link>
  );
};

export const ConceptRows = ({
  concepts,
  best,
  large,
  columns,
}: {
  concepts: TrickSummary[];
  best?: BestScores;
  large?: boolean;
  columns: number;
}) => (
  // The outer gap makes up for the half gap around each row.
  <View className="-m-1 flex-row flex-wrap">
    {concepts.map((concept) => (
      <View
        key={concept.name}
        className="p-1"
        style={{ width: `${(100 / columns).toString()}%` as `${number}%` }}
      >
        <ConceptRow
          concept={concept}
          score={best?.[concept.id]}
          large={large}
        />
      </View>
    ))}
  </View>
);
