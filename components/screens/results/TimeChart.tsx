import { Icon } from "~/components/ui/Icon";
import { Text } from "~/components/ui/Text";
import { Mark } from "~/lib/quiz/grade";
import { useColors } from "~/lib/theme";
import { Minus, X } from "lucide-react-native";
import { View } from "react-native";

const HEIGHT = 84;
const MOST_WIDE = 20;

export function TimeChart({
  marks,
  times,
}: {
  marks: (Mark | "not reached")[];
  times: number[];
}) {
  const colors = useColors();
  const fills = {
    right: colors.good,
    wrong: colors.bad,
    skipped: colors.skip,
    "not reached": colors.skip,
  };
  const longest = Math.max(...times, 1);
  const isDense = marks.length > MOST_WIDE;
  const gap = isDense ? 1 : 3;
  const radius = isDense ? 2 : 5;
  const labelled = (i: number) => i === 0 || (i + 1) % (isDense ? 10 : 5) === 0;

  return (
    <View
      role="img"
      aria-label={`Seconds for each question: ${times.map((time) => Math.round(time)).join(", ")}`}
    >
      <View className="flex-row items-end" style={{ height: HEIGHT, gap }}>
        {marks.map((mark, i) => (
          <View
            key={i}
            className="flex-1 animate-grow-up items-center justify-end overflow-hidden motion-reduce:animate-none"
            style={{
              height: Math.max(
                isDense ? 3 : 26,
                ((times[i] ?? 0) / longest) * HEIGHT,
              ),
              animationDelay: `${((i * 300) / marks.length).toString()}ms`,
              paddingBottom: isDense ? 0 : 4,
              borderTopLeftRadius: radius,
              borderTopRightRadius: radius,
              backgroundColor: fills[mark],
            }}
          >
            {!isDense && mark === "wrong" && (
              <X size={12} strokeWidth={3} color={colors.fg} />
            )}
            {!isDense && mark === "skipped" && (
              <Icon as={Minus} size={12} strokeWidth={3} className="text-fg" />
            )}
          </View>
        ))}
      </View>
      <View className="flex-row border-t-2 border-fg pt-1" style={{ gap }}>
        {marks.map((_, i) => (
          <View key={i} className="flex-1 items-center">
            {labelled(i) && (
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
