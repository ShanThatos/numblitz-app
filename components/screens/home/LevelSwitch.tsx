import { Text } from "~/components/ui/Text";
import { Level, useLevel } from "~/lib/level";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

const LEVELS: [Level, string, string][] = [
  ["elementary", "Elementary", "Elementary"],
  ["middle", "Middle school", "Middle"],
];

/** Which tricks to show. It starts from the student's grade. */
export function LevelSwitch({ short }: { short?: boolean }) {
  const { level, setLevel } = useLevel();
  return (
    <View
      role="radiogroup"
      aria-label="School"
      className="flex-row rounded-[14px] bg-pale p-[3px]"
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
            level === value && "bg-strong",
          )}
        >
          <Text
            numberOfLines={1}
            className={cn(
              "text-sm font-semibold",
              level === value && "text-onstrong",
            )}
          >
            {short ? shortName : name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
