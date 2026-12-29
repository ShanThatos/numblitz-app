import { MathProblem } from "~/api/types";
import { Text } from "~/components/ui/Text";
import { boxCount, hasPoint, InputState } from "~/lib/quiz/input";
import { View } from "react-native";

export type Hint = [key: string, action: string];

/** The keys that only some answers need. */
export const typingHints = (
  format: MathProblem["format"],
  { rightToLeft }: InputState,
): Hint[] => [
  ...(boxCount(format) > 1 ? [["Tab", "next box"] satisfies Hint] : []),
  ["−", "sign"],
  ...(hasPoint(format) ? [[".", "point"] satisfies Hint] : []),
  ["Space", rightToLeft ? "type →" : "type ←"],
];

/**
 * What a laptop's keys do, in place of keys on the screen. They stand on coral,
 * or `onPage`, which is dark in dark mode.
 */
export const KeyHints = ({
  hints,
  onPage,
}: {
  hints: Hint[];
  onPage?: boolean;
}) => (
  <View className="flex-row flex-wrap items-center justify-center gap-x-7 gap-y-3">
    {hints.map(([key, action]) => (
      <View key={key} className="flex-row items-center gap-2">
        <View className="rounded-lg bg-tile px-2.5 py-1">
          <Text className="text-[15px] text-ink font-semibold">{key}</Text>
        </View>
        <Text className={onPage ? "text-fg" : "text-ink"}>{action}</Text>
      </View>
    ))}
  </View>
);
