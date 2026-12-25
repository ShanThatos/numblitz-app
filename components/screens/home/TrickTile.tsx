import { memo } from "react";
import { prefetchTrick, TrickSummary } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { Text } from "~/components/ui/Text";
import { fromNotation, mathWidth } from "~/lib/math";
import { useColors } from "~/lib/theme";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { Pressable, View } from "react-native";

interface TrickTileProps {
  trick: TrickSummary;
  done: boolean;
  large?: boolean;
}

/** An example problem and the trick's name. Coral once the trick is done. */
export const TrickTile = memo(function TrickTile({
  trick,
  done,
  large,
}: TrickTileProps) {
  const colors = useColors();
  const width = mathWidth(fromNotation(trick.example), 700);
  // Long examples get smaller, to fit a tile on the narrowest phones.
  const small = Math.max(14.5, Math.min(19, 106 / width));
  return (
    <Link href={trickPath(trick)} asChild>
      <Pressable
        aria-label={`${trick.title}${done ? ", done" : ""}`}
        onPressIn={() => {
          prefetchTrick(trick.name);
        }}
        onHoverIn={() => {
          prefetchTrick(trick.name);
        }}
        className={cn(
          "grow justify-between gap-1 rounded-[14px] border-[1.5px] active:scale-[0.98] active:opacity-70 web:transition web:duration-150 web:hover:opacity-80",
          large ? "min-h-[118px] px-4 py-3.5" : "min-h-[74px] px-2.5 py-2",
          done ? "border-coral bg-coral" : "border-line bg-card",
        )}
      >
        <Maths
          size={large ? (width > 6.5 ? 21 : 24) : small}
          weight={700}
          color={done ? colors.ink : undefined}
        >
          {trick.example}
        </Maths>
        <Text
          className={cn(
            large ? "text-base leading-5" : "text-sm leading-[17px]",
            done && "text-ink",
          )}
        >
          {trick.title}
        </Text>
      </Pressable>
    </Link>
  );
});

export function TrickTiles({
  tricks,
  isDone,
  columns,
  large,
}: {
  tricks: TrickSummary[];
  isDone: (trick: TrickSummary) => boolean;
  columns: number;
  large?: boolean;
}) {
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
            <TrickTile trick={trick} done={isDone(trick)} large={large} />
          </View>
        ))}
      </View>
    </View>
  );
}
