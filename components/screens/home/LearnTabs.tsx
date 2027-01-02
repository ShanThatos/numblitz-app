import { LearnTab } from "~/api/tricks";
import { Text } from "~/components/ui/Text";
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
}: {
  tabs: LearnTab[];
  selected: LearnTab;
  onSelect: (tab: LearnTab) => void;
}) => {
  return (
    <View role="tablist" className="flex-row items-end gap-1">
      {tabs.map((tab) => (
        <Pressable
          key={tab}
          role="tab"
          aria-selected={tab === selected}
          onPress={() => {
            onSelect(tab);
          }}
          className="group h-[46px] grow items-center justify-center rounded-t-[14px] bg-key px-2 active:opacity-70 aria-selected:h-[50px] aria-selected:bg-page wide:grow-0 wide:px-6 narrow:px-1"
        >
          <Text
            numberOfLines={1}
            className="font-semibold text-[15px] text-ink group-aria-selected:font-bold group-aria-selected:text-fg wide:text-[17px] narrow:text-[13px]"
          >
            {TAB_NAMES[tab]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};
