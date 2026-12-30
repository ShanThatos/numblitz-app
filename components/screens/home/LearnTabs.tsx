import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { LearnTab } from "~/api/tricks";
import { Text } from "~/components/ui/Text";
import { HAS_APPLE_SWITCHES } from "~/lib/look";
import { cn } from "~/lib/utils";
import { Pressable, useWindowDimensions, View } from "react-native";

export const LEARN_TABS: LearnTab[] = ["mental", "concepts", "problems"];

export const TAB_NAMES: Record<LearnTab, string> = {
  mental: "Mental Math",
  concepts: "Concepts",
  problems: "Problem Solving",
};

/** The parts of Learn, as folder tabs at the lower edge of the coral. */
export const LearnTabs = ({
  tabs,
  selected,
  onSelect,
  wide,
}: {
  tabs: LearnTab[];
  selected: LearnTab;
  onSelect: (tab: LearnTab) => void;
  wide?: boolean;
}) => {
  // Three tabs barely fit on the smallest phones.
  const narrow = useWindowDimensions().width < 375;
  if (HAS_APPLE_SWITCHES)
    return (
      <View className={wide ? "w-[420px] pb-3" : "mx-1 pb-3"}>
        <SegmentedControl
          accessibilityLabel="Part of Learn"
          appearance="light"
          values={tabs.map((tab) => TAB_NAMES[tab])}
          selectedIndex={tabs.indexOf(selected)}
          onChange={({ nativeEvent }) => {
            onSelect(tabs[nativeEvent.selectedSegmentIndex]);
          }}
        />
      </View>
    );
  return (
    <View role="tablist" className="flex-row items-end gap-1">
      {tabs.map((tab) => {
        const isHere = tab === selected;
        return (
          <Pressable
            key={tab}
            role="tab"
            aria-selected={isHere}
            onPress={() => {
              onSelect(tab);
            }}
            className={cn(
              "items-center justify-center rounded-t-[14px] active:opacity-70",
              wide ? "px-6" : narrow ? "grow px-1" : "grow px-2",
              isHere ? "h-[50px] bg-page" : "h-[46px] bg-key",
            )}
          >
            <Text
              numberOfLines={1}
              className={cn(
                wide ? "text-[17px]" : narrow ? "text-[13px]" : "text-[15px]",
                isHere ? "font-bold" : "text-ink font-semibold",
              )}
            >
              {TAB_NAMES[tab]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
