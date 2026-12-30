import { MenuView } from "@expo/ui/community/menu";
import { Text } from "~/components/ui/Text";
import { Level, useLevel } from "~/lib/level";
import { HAS_APPLE_SWITCHES } from "~/lib/look";
import { cn } from "~/lib/utils";
import { ChevronsUpDown } from "lucide-react-native";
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
  if (HAS_APPLE_SWITCHES)
    return (
      <MenuView
        actions={LEVELS.map(([value, title]) => ({
          id: value,
          title,
          state: value === level ? "on" : "off",
        }))}
        onPressAction={({ nativeEvent }) => {
          setLevel(nativeEvent.event as Level);
        }}
      >
        <View
          accessible
          role="button"
          aria-label={`School: ${LEVELS.find(([value]) => value === level)?.[1] ?? ""}`}
          className="h-10 flex-row items-center gap-1 rounded-full bg-key pl-3.5 pr-2.5"
        >
          <Text className="text-[15px] text-ink font-semibold">
            {LEVELS.find(([value]) => value === level)?.[1] ?? ""}
          </Text>
          <ChevronsUpDown size={16} color="#121014" />
        </View>
      </MenuView>
    );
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
