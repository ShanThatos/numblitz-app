import { memo } from "react";
import { trickPath, TrickSummary } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { Text } from "~/components/ui/Text";
import { mathWidth, parseNotation } from "~/lib/math";
import { useColors } from "~/lib/theme";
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
  const isLong = mathWidth(parseNotation(trick.example)) > 11.5;
  return (
    <Link href={trickPath(trick)} asChild>
      <Pressable
        aria-label={`${trick.title}${done ? ", done" : ""}`}
        className={cn(
          "grow justify-between gap-1 rounded-[14px] border-[1.5px] active:opacity-70 web:transition-opacity web:hover:opacity-80",
          large ? "min-h-[118px] px-4 py-3.5" : "min-h-[74px] px-2.5 py-2",
          done ? "border-coral bg-coral" : "border-line bg-card",
        )}
      >
        <Maths
          size={large ? (isLong ? 21 : 24) : isLong ? 15.5 : 19}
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
