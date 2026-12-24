import { Text } from "~/components/ui/Text";
import { Mark } from "~/lib/quiz/grade";
import { useColors } from "~/lib/theme";
import { Minus, X } from "lucide-react-native";
import { View } from "react-native";

const HEIGHT = 84;

/** A bar for each question: its height is the time, its color the result. */
export function TimeChart({
  marks,
  times,
}: {
  marks: Mark[];
  times: number[];
}) {
  const colors = useColors();
  const fills = { right: colors.good, wrong: colors.bad, skipped: colors.skip };
  const longest = Math.max(...times, 1);
  const labelled = (i: number) => i === 0 || (i + 1) % 5 === 0;

  return (
    <View
      role="img"
      aria-label={`Seconds for each question: ${times.map((time) => Math.round(time)).join(", ")}`}
    >
      <View className="flex-row items-end gap-[3px]" style={{ height: HEIGHT }}>
        {marks.map((mark, i) => (
          <View
            key={i}
            className="flex-1 items-center justify-end rounded-t-[5px] pb-1"
            style={{
              height: Math.max(26, ((times[i] ?? 0) / longest) * HEIGHT),
              backgroundColor: fills[mark],
            }}
          >
            {mark === "wrong" && (
              <X size={12} strokeWidth={3} color={colors.fg} />
            )}
            {mark === "skipped" && (
              <Minus size={12} strokeWidth={3} color={colors.fg} />
            )}
          </View>
        ))}
      </View>
      <View className="flex-row gap-[3px] border-t-2 border-fg pt-1">
        {marks.map((_, i) => (
          <View key={i} className="flex-1 items-center">
            {labelled(i) && (
              // Wider than its bar, so that two digits fit.
              <Text className="w-6 text-center text-[13px] text-soft">
                {i + 1}
              </Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
