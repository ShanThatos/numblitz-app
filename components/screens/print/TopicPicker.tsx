import { useState } from "react";
import { useFamilies } from "~/api/families";
import { MOST_QUIZ_PROBLEMS, QuizTopic } from "~/api/prints";
import { LearnTab, TrickSummary, useTricks } from "~/api/tricks";
import { TAB_NAMES } from "~/components/screens/home/LearnTabs";
import { useTopicSearch } from "~/components/screens/search/SearchResults";
import { Loading } from "~/components/ui/Loading";
import { Drawer, Turn } from "~/components/ui/motion";
import { CardsPlaceholder } from "~/components/ui/Placeholders";
import { fontFamily, Text } from "~/components/ui/Text";
import { TextBox } from "~/components/ui/TextBox";
import { useLevel } from "~/lib/level";
import { roomIn } from "~/lib/print/pick";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Check, ChevronDown, Search } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Choice } from "./Choice";

const TABS: LearnTab[] = ["mental", "concepts", "problems"];
const LEVELS = [
  ["elementary", "Elementary"],
  ["middle", "Middle school"],
] as const;

interface Picking {
  picked: QuizTopic[];
  onToggle: (name: string) => void;
}

/** Topics with a box to check. */
const TopicRows = ({
  tricks,
  picked,
  onToggle,
}: Picking & { tricks: TrickSummary[] }) => {
  const colors = useColors();
  const isFull = roomIn(picked) <= 0;
  const rows = tricks.map(({ name, title }) => {
    const isPicked = picked.some((topic) => topic.name === name);
    const isOff = isFull && !isPicked;
    return (
      <Pressable
        key={name}
        role="checkbox"
        aria-checked={isPicked}
        aria-label={title}
        disabled={isOff}
        onPress={() => {
          onToggle(name);
        }}
        className={cn(
          "min-h-12 flex-row items-center gap-3 border-t border-line px-4 py-2 active:opacity-70",
          isOff && "opacity-50",
        )}
      >
        <View
          className={cn(
            "h-6 w-6 items-center justify-center rounded-md border-2",
            isPicked ? "border-strong bg-strong" : "border-soft",
          )}
        >
          {isPicked && (
            <Check size={16} strokeWidth={3.5} color={colors.onstrong} />
          )}
        </View>
        <Text className="flex-1 text-[17px] leading-6">{title}</Text>
      </Pressable>
    );
  });
  return (
    <>
      {isFull && (
        <Text className="px-4 pb-2.5 pt-2 text-[15px] text-soft">
          {`That’s ${MOST_QUIZ_PROBLEMS.toString()} problems, the most for one quiz. Lower a number below to add a topic.`}
        </Text>
      )}
      {rows}
    </>
  );
};

/** All topics in their drawers, as on Learn, and a box to find one. */
export const TopicPicker = (picking: Picking) => {
  const colors = useColors();
  const { level, setLevel } = useLevel();
  const { families, failed, refresh } = useFamilies();
  const { data: tricks } = useTricks();
  const search = useTopicSearch(tricks);
  const [text, setText] = useState("");
  const [open, setOpen] = useState<string>();
  const found = text.trim() ? search(text).map(({ trick }) => trick) : null;

  const drawers = () => {
    if (!families)
      return (
        <Loading failed={failed} onRetry={() => void refresh()}>
          <CardsPlaceholder count={6} className="h-[50px]" />
        </Loading>
      );
    return (
      <>
        <Choice
          label="School"
          options={LEVELS}
          value={level}
          onChange={setLevel}
        />
        {TABS.map((tab) => {
          const own = families.filter((family) => family.tab === tab);
          if (!own.length) return null;
          return (
            <View key={tab} className="gap-2 pt-2">
              <Text role="heading" aria-level={3} className="font-semibold">
                {TAB_NAMES[tab]}
              </Text>
              <View className="overflow-hidden rounded-[18px] border border-line bg-card">
                {own.map(({ name, title, tricks }, i) => {
                  const isOpen = open === name;
                  const count = tricks.filter((trick) =>
                    picking.picked.some((topic) => topic.name === trick.name),
                  ).length;
                  return (
                    <View
                      key={name}
                      className={i ? "border-t border-line" : ""}
                    >
                      <Pressable
                        role="button"
                        aria-expanded={isOpen}
                        className="min-h-[50px] flex-row items-center gap-2 py-2 pl-4 pr-3.5 active:opacity-70"
                        onPress={() => {
                          setOpen(isOpen ? undefined : name);
                        }}
                      >
                        <Text className="flex-1 text-[17px] font-semibold">
                          {title}
                        </Text>
                        {count > 0 && (
                          <Text className="text-[15px] text-soft">
                            {`${count.toString()} picked`}
                          </Text>
                        )}
                        <Turn on={isOpen}>
                          <ChevronDown size={22} color={colors.fg} />
                        </Turn>
                      </Pressable>
                      <Drawer open={isOpen}>
                        <TopicRows {...picking} tricks={tricks} />
                      </Drawer>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </>
    );
  };

  return (
    <View className="gap-3">
      <View className="h-[50px] flex-row items-center gap-2.5 rounded-2xl border border-line bg-card pl-3.5 focus-within:border-tick">
        <Search size={20} color={colors.soft} />
        <TextBox
          aria-label="Find a topic"
          placeholder="Find a topic"
          placeholderTextColor={colors.soft}
          value={text}
          onChangeText={setText}
          autoCapitalize="none"
          autoCorrect={false}
          className="h-full min-w-0 flex-1 pr-3.5 web:outline-none"
          style={{
            color: colors.fg,
            fontFamily: fontFamily(500),
            fontSize: 17,
          }}
        />
      </View>
      {found ? (
        found.length ? (
          <View className="-mt-px overflow-hidden rounded-[18px] border border-line bg-card">
            <TopicRows {...picking} tricks={found} />
          </View>
        ) : (
          <Text>Nothing found. Try another word, such as fractions.</Text>
        )
      ) : (
        drawers()
      )}
    </View>
  );
};
