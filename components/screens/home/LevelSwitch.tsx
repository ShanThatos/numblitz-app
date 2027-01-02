import { Level } from "~/api/types";
import { Text } from "~/components/ui/Text";
import { useLevel } from "~/lib/level";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

const LEVELS: [Level, string, string][] = [
  ["elementary", "Elementary", "Elementary"],
  ["middle", "Middle School", "Middle"],
];

export function LevelSwitch({ short }: { short?: boolean }) {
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
            "group h-[38px] items-center justify-center rounded-[11px] active:scale-[0.95] active:opacity-70 aria-checked:bg-deep",
            short ? "px-2" : "px-3.5",
          )}
        >
          <Text
            numberOfLines={1}
            className="font-semibold text-sm text-ink chosen:text-white"
          >
            {short ? shortName : name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
