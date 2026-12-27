import { MathText } from "~/components/math/MathText";
import { LessonIdea } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { View } from "react-native";

const SIDE = 52;

/** A rectangle cut into pieces. Each piece is its row times its column. */
export function AreaBox({ top, left, cells }: NonNullable<LessonIdea["box"]>) {
  // In a box of four, the pieces between the corners belong together.
  const isPale = (row: number, column: number) =>
    left.length === 2 && top.length === 2 && row !== column;
  return (
    <View className="w-full max-w-[320px] self-center">
      <View className="flex-row" style={{ paddingLeft: SIDE }}>
        {top.map((side, i) => (
          <View key={i} className="flex-1 items-center pb-1.5">
            <MathText size={19} weight={600}>
              {side}
            </MathText>
          </View>
        ))}
      </View>
      <View className="flex-row">
        <View style={{ width: SIDE }}>
          {left.map((side, i) => (
            <View key={i} className="h-[64px] items-end justify-center pr-3">
              <MathText size={19} weight={600}>
                {side}
              </MathText>
            </View>
          ))}
        </View>
        <View className="flex-1 overflow-hidden rounded-2xl border-2 border-tick">
          {cells.map((row, i) => (
            <View
              key={i}
              className={cn(
                "h-[64px] flex-row",
                i > 0 && "border-t-2 border-tick",
              )}
            >
              {row.map((cell, j) => (
                <View
                  key={j}
                  className={cn(
                    "flex-1 items-center justify-center",
                    j > 0 && "border-l-2 border-tick",
                    isPale(i, j) ? "bg-pale" : "bg-card",
                  )}
                >
                  <MathText size={21} align="center">
                    {cell}
                  </MathText>
                </View>
              ))}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
