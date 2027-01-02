import { LearnTab } from "~/api/tricks";
import { Text } from "~/components/ui/Text";
import useWindowSize from "~/hooks/use-window-size";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

export const LEARN_TABS: LearnTab[] = ["mental", "concepts", "problems"];

export const TAB_NAMES: Record<LearnTab, string> = {
  mental: "Mental Math",
  concepts: "Concepts",
  problems: "Problem Solving",
};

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
  const narrow = useWindowSize().width < 375;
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
