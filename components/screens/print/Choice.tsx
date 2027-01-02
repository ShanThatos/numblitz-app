import { Text } from "~/components/ui/Text";
import { LEVELS } from "~/lib/tournament";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

export const LEVEL_OPTIONS = [
  ["elementary", LEVELS.elementary],
  ["middle", LEVELS.middle],
] as const;

export const Choice = <T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) => {
  const isTight = options.length > 2;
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
            "group h-11 items-center justify-center rounded-xl px-1 active:scale-[0.96] active:opacity-70 aria-checked:bg-strong",
            isTight ? "grow" : "flex-1",
          )}
        >
          <Text
            numberOfLines={1}
            className={cn(
              "font-semibold chosen:text-onstrong",
              isTight && "text-[15px] narrow:text-[13px]",
            )}
          >
            {name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};
