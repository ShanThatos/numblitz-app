import { Text } from "~/components/ui/Text";
import { Pressable, View } from "react-native";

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
        className="group h-11 justify-center rounded-xl border border-line bg-card px-4 active:scale-[0.96] active:opacity-70 aria-selected:border-strong aria-selected:bg-strong web:transition web:duration-150"
      >
        <Text className="font-semibold chosen:text-onstrong">{label}</Text>
      </Pressable>
    ))}
  </View>
);
