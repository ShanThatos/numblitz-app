import { Text } from "~/components/ui/Text";
import { Level, useLevel } from "~/lib/level";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

const LEVELS: [Level, string, string][] = [
  ["elementary", "Elementary", "Elementary"],
  ["middle", "Middle school", "Middle"],
];

/** Which tricks to show. It starts from the student's grade. */
export function LevelSwitch({
  short,
}: {
  /** On a phone, where it stands on coral. */
  short?: boolean;
}) {
  const { level, setLevel } = useLevel();
  return (
    <View
      role="radiogroup"
      aria-label="School"
      className={cn(
        "flex-row rounded-[14px] p-[3px]",
        short ? "bg-key" : "bg-pale",
      )}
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
            short ? "px-2" : "flex-1 px-3",
            level === value && (short ? "bg-deep" : "bg-strong"),
          )}
        >
          <Text
            numberOfLines={1}
            className={cn(
              "text-sm font-semibold",
              short && "text-ink",
              level === value && (short ? "text-[#fff]" : "text-onstrong"),
            )}
          >
            {short ? shortName : name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
