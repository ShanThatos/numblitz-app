import { memo } from "react";
import { DONE_SCORE } from "~/api/scores";
import { prefetchTrick, TrickSummary } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { DoneMark } from "~/components/ui/DoneMark";
import { Text } from "~/components/ui/Text";
import { fromNotation, mathWidth } from "~/lib/math";
import { BestScores } from "~/lib/quiz/deviceScores";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { Pressable, useWindowDimensions, View } from "react-native";

interface TrickTileProps {
  trick: TrickSummary;
  /** The best score so far. */
  score?: number;
  large?: boolean;
  /** How wide a small tile is inside. */
  room?: number;
}

/** An example problem and the trick's name, with a mark for how far the student is. */
export const TrickTile = memo(function TrickTile({
  trick,
  score,
  large,
  room,
}: TrickTileProps) {
  const mark = <DoneMark score={score} size={large ? 24 : 20} />;
  const status =
    score === undefined
      ? ""
      : score >= DONE_SCORE
        ? ", done"
        : `, best score ${score.toFixed(0)}%`;
  const width = mathWidth(fromNotation(trick.example), 700);
  // Long examples get smaller, to fit a tile on the narrowest phones.
  const small = Math.max(14.5, Math.min(19, 106 / width));
  // Beside an example that needs the whole tile, the mark moves to the name.
  const isBelow = !!room && small * width + 24 > room;
  return (
    <Link href={trickPath(trick)} asChild>
      <Pressable
        aria-label={trick.title + status}
        onPressIn={() => {
          prefetchTrick(trick.name);
        }}
        onHoverIn={() => {
          prefetchTrick(trick.name);
        }}
        className={cn(
          "grow justify-between gap-1 rounded-[14px] border-[1.5px] border-line bg-card active:scale-[0.98] active:opacity-70 web:transition web:duration-150 web:hover:opacity-80",
          large ? "min-h-[118px] px-4 py-3.5" : "min-h-[74px] px-2.5 py-2",
        )}
      >
        <View className="flex-row items-start justify-between gap-1">
          <Maths size={large ? (width > 6.5 ? 21 : 24) : small} weight={700}>
            {trick.example}
          </Maths>
          {!isBelow && mark}
        </View>
        <View className="flex-row items-end justify-between gap-1">
          <Text
            className={cn(
              "shrink",
              large ? "text-base leading-5" : "text-sm leading-[17px]",
            )}
          >
            {/* Lets a long name break after a slash. */}
            {trick.title.replace("/", "/\u200B")}
          </Text>
          {isBelow && mark}
        </View>
      </Pressable>
    </Link>
  );
});

export function TrickTiles({
  tricks,
  best,
  columns,
  large,
}: {
  tricks: TrickSummary[];
  best?: BestScores;
  columns: number;
  large?: boolean;
}) {
  // What is left beside the edges of the page, the drawer and the tile.
  const drawer = Math.min(useWindowDimensions().width, 640) - 54;
  const room = large ? undefined : drawer / columns - 31;
  // The outer gap makes up for the half gap around each tile.
  return (
    <View className={large ? "-m-1.5" : "-m-1"}>
      <View className="flex-row flex-wrap">
        {tricks.map((trick) => (
          <View
            key={trick.name}
            className={large ? "p-1.5" : "p-1"}
            style={{ width: `${(100 / columns).toString()}%` as `${number}%` }}
          >
            <TrickTile
              trick={trick}
              score={best?.[trick.id]}
              large={large}
              room={room}
            />
          </View>
        ))}
      </View>
    </View>
  );
}
