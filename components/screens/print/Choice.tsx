import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { Text } from "~/components/ui/Text";
import { HAS_APPLE_SWITCHES } from "~/lib/look";
import { LEVELS } from "~/lib/tournament";
import { cn } from "~/lib/utils";
import { Pressable, useWindowDimensions, View } from "react-native";

export const LEVEL_OPTIONS = [
  ["elementary", LEVELS.elementary],
  ["middle", LEVELS.middle],
] as const;

/** Two or three things side by side, of which one is picked. */
export const Choice = <T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  /** For screen readers, because the options say it themselves. */
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) => {
  // Three barely fit on a phone, so each gets the room of its words.
  const isTight = options.length > 2;
  const isNarrow = useWindowDimensions().width < 375;
  if (HAS_APPLE_SWITCHES)
    return (
      <SegmentedControl
        accessibilityLabel={label}
        values={options.map(([, name]) => name)}
        selectedIndex={options.findIndex(([key]) => key === value)}
        onChange={({ nativeEvent }) => {
          onChange(options[nativeEvent.selectedSegmentIndex][0]);
        }}
      />
    );
  return (
    <View
      role="radiogroup"
      aria-label={label}
      className="flex-row rounded-2xl border border-line bg-card p-1"
    >
      {options.map(([key, name]) => (
        <Pressable
          key={key}
          role="radio"
          aria-checked={key === value}
          onPress={() => {
            onChange(key);
          }}
          className={cn(
            "h-11 items-center justify-center rounded-xl px-1 active:opacity-70",
            isTight ? "grow" : "flex-1",
            key === value && "bg-strong",
          )}
        >
          <Text
            numberOfLines={1}
            className={cn(
              "font-semibold",
              isTight && (isNarrow ? "text-[13px]" : "text-[15px]"),
              key === value && "text-onstrong",
            )}
          >
            {name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};
