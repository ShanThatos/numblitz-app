import { DONE_SCORE } from "~/api/scores";
import { prefetchTrick, TrickSummary } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { DoneMark } from "~/components/ui/DoneMark";
import { Text } from "~/components/ui/Text";
import { fromNotation, mathWidth } from "~/lib/math";
import { BestScores } from "~/lib/quiz/deviceScores";
import { useColors } from "~/lib/theme";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, useWindowDimensions, View } from "react-native";

/**
 * An example goes beside the title only where both fit on one line, and only if it adds something:
 * "Socks in the dark" can stand in the line below the title already.
 */
export const hasRoomForExample = (
  {
    title,
    inside,
    example,
  }: Pick<TrickSummary, "title" | "inside" | "example">,
  room: number,
) =>
  !inside?.toLowerCase().includes(example.toLowerCase()) &&
  16 * (0.56 * title.length + mathWidth(fromNotation(example), 700)) + 16 <=
    room;

/** A concept's name and what its page has. An example alone wouldn't say it. */
const ConceptRow = ({
  concept,
  score,
  room,
}: {
  concept: TrickSummary;
  score?: number;
  /** On a laptop, how wide the row is for its words. */
  room?: number;
}) => {
  const colors = useColors();
  const large = !!room;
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
          large ? "min-h-[64px] py-2.5 pl-4" : "min-h-[58px] py-2 pl-3",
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
        {large && hasRoomForExample(concept, room) && (
          <Maths size={16} weight={700}>
            {concept.example}
          </Maths>
        )}
        <DoneMark score={score} size={large ? 24 : 20} />
        <ChevronRight size={18} strokeWidth={2.4} color={colors.soft} />
      </Pressable>
    </Link>
  );
};

/** One below another on a laptop too, so that titles and examples have room. */
export const ConceptRows = ({
  concepts,
  best,
  large,
}: {
  concepts: TrickSummary[];
  best?: BestScores;
  large?: boolean;
}) => {
  // On a laptop: what is left beside the list of drawers, the edges, a mark and an arrow.
  const { width } = useWindowDimensions();
  const room = large ? Math.min(width, 1280) - 557 : undefined;
  return (
    <View className="gap-2">
      {concepts.map((concept) => (
        <ConceptRow
          key={concept.name}
          concept={concept}
          score={best?.[concept.id]}
          room={room}
        />
      ))}
    </View>
  );
};
