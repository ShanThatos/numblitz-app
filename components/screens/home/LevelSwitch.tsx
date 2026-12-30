import { Text } from "~/components/ui/Text";
import { Level, useLevel } from "~/lib/level";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

const LEVELS: [Level, string, string][] = [
  ["elementary", "Elementary", "Elementary"],
  ["middle", "Middle School", "Middle"],
];

/** Which tricks to show. It starts from the student's grade, and always stands on coral. */
export function LevelSwitch({
  short,
}: {
  /** On a phone. */
  short?: boolean;
}) {
  const { level, setLevel } = useLevel();
  return (
    <View
      role="radiogroup"
      aria-label="School"
      className={cn("flex-row rounded-[14px] bg-key p-[3px]")}
    >
      {LEVELS.map(([value, name, shortName]) => (
        <Pressable
          key={value}
          role="radio"
          aria-label={name}
          aria-checked={level === value}
          hitSlop={4}
          onPress={() => {
            setLevel(value);
          }}
          className={cn(
            "h-[38px] items-center justify-center rounded-[11px] active:opacity-70",
            short ? "px-2" : "px-3.5",
            level === value && "bg-deep",
          )}
        >
          <Text
            numberOfLines={1}
            className={cn(
              "text-sm font-semibold",
              level === value ? "text-[#fff]" : "text-ink",
            )}
          >
            {short ? shortName : name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
