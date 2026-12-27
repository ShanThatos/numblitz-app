import { Text } from "~/components/ui/Text";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

/** Picks what a list shows. */
export const Tabs = <T extends string>({
  tabs,
  active,
  onPress,
}: {
  tabs: { key: T; label: string }[];
  active: T;
  onPress: (key: T) => void;
}) => (
  <View role="tablist" className="flex-row flex-wrap gap-2">
    {tabs.map(({ key, label }) => (
      <Pressable
        key={key}
        role="tab"
        aria-selected={key === active}
        onPress={() => {
          onPress(key);
        }}
        className={cn(
          "h-11 justify-center rounded-xl border px-4 active:opacity-70",
          key === active ? "border-strong bg-strong" : "border-line bg-card",
        )}
      >
        <Text
          className={cn("font-semibold", key === active && "text-onstrong")}
        >
          {label}
        </Text>
      </Pressable>
    ))}
  </View>
);
