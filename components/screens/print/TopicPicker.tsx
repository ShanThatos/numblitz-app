import { useState } from "react";
import { FamilyWithTricks, useFamilies } from "~/api/families";
import { MOST_QUIZ_PROBLEMS, MOST_QUIZ_TOPICS, QuizTopic } from "~/api/prints";
import { LearnTab, TrickSummary, useTricks } from "~/api/tricks";
import { LEARN_TABS, TAB_NAMES } from "~/components/screens/home/LearnTabs";
import { useTopicSearch } from "~/components/screens/search/SearchResults";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { Drawer, Sheet, Turn } from "~/components/ui/motion";
import { CardsPlaceholder } from "~/components/ui/Placeholders";
import { fontFamily, Text } from "~/components/ui/Text";
import { TextBox } from "~/components/ui/TextBox";
import useBackCloses from "~/hooks/use-back-closes";
import useWideScreen from "~/hooks/use-wide-screen";
import { useLevel } from "~/lib/level";
import { hasMostTopics, roomIn, totalOf } from "~/lib/print/pick";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Check, ChevronDown, Search, X } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Choice } from "./Choice";

/** Such as "30 problems". */
export const countOf = (count: number) =>
  `${count.toString()} ${count === 1 ? "problem" : "problems"}`;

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
  const isFull = hasMostTopics(picked) || roomIn(picked) <= 0;
  return tricks.map(({ name, title }) => {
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
          "min-h-[50px] flex-row items-center gap-3 border-t border-line px-4 py-2 active:opacity-70",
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
};

/** The topics of one tab of Learn, in the same drawers. */
const Drawers = ({
  families,
  ...picking
}: Picking & { families: FamilyWithTricks[] }) => {
  const colors = useColors();
  const [open, setOpen] = useState<string>();
  return (
    <View className="overflow-hidden rounded-[18px] border border-line bg-card">
      {families.map(({ name, title, tricks }, i) => {
        const isOpen = open === name;
        const count = tricks.filter((trick) =>
          picking.picked.some((topic) => topic.name === trick.name),
        ).length;
        return (
          <View key={name} className={i ? "border-t border-line" : ""}>
            <Pressable
              role="button"
              aria-expanded={isOpen}
              className="min-h-[54px] flex-row items-center gap-2 py-2 pl-4 pr-3.5 active:opacity-70"
              onPress={() => {
                setOpen(isOpen ? undefined : name);
              }}
            >
              <Text className="flex-1 text-[17px] font-semibold">{title}</Text>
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
  );
};

/** Over the page: a box to find topics, and all of them in their drawers. */
export const TopicPicker = ({
  open,
  onClose,
  ...picking
}: Picking & { open: boolean; onClose: () => void }) => {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const wide = useWideScreen();
  const { level, setLevel } = useLevel();
  const { families, failed, refresh } = useFamilies();
  const { data: tricks } = useTricks();
  const search = useTopicSearch(tricks);
  const [text, setText] = useState("");
  const [tab, setTab] = useState<LearnTab>("mental");
  const found = text.trim() ? search(text).map(({ trick }) => trick) : null;
  const { picked } = picking;
  const most = MOST_QUIZ_TOPICS.toString();
  const count = picked.length.toString();
  // It stays in view, and nothing below it moves.
  const about = !picked.length
    ? `Up to ${most} for one quiz`
    : hasMostTopics(picked)
      ? `${count} of ${most} picked. To add another, take one out.`
      : roomIn(picked) <= 0
        ? `${MOST_QUIZ_PROBLEMS.toString()} problems, the most for one quiz. To add a topic, lower a number first.`
        : `${count} of ${most} picked, ${countOf(totalOf(picked))}`;
  const tabs = LEARN_TABS.filter((key) =>
    families?.some((family) => family.tab === key),
  );
  const close = useBackCloses(open, () => {
    setText("");
    onClose();
  });

  const all = () =>
    families ? (
      <>
        <Choice
          label="Kind of topic"
          options={tabs.map((key) => [key, TAB_NAMES[key]] as const)}
          value={tab}
          onChange={setTab}
        />
        <Drawers
          key={tab}
          {...picking}
          families={families.filter((family) => family.tab === tab)}
        />
        <Pressable
          role="button"
          className="min-h-11 justify-center self-start active:opacity-70"
          onPress={() => {
            setLevel(level === "elementary" ? "middle" : "elementary");
          }}
        >
          <Text className="underline font-semibold">
            {level === "elementary"
              ? "Show middle school topics too"
              : "Show only elementary topics"}
          </Text>
        </Pressable>
      </>
    ) : (
      <Loading failed={failed} onRetry={() => void refresh()}>
        <CardsPlaceholder count={6} className="h-[54px]" />
      </Loading>
    );

  return (
    <Sheet open={open} onClose={close} closeLabel="Close topics">
      <View
        className={cn(
          "flex-1 bg-page",
          wide && "rounded-[22px] border border-line",
        )}
        style={{ paddingTop: insets.top }}
      >
        <View className="gap-3 border-b border-line px-4 pb-3 pt-3">
          <View className="min-h-[50px] flex-row items-center gap-3">
            <View className="flex-1">
              <Text role="heading" aria-level={2} className="text-xl font-bold">
                Pick topics
              </Text>
              <Text aria-live="polite" className="text-[15px] text-soft">
                {about}
              </Text>
            </View>
            <Button small className="px-5" onPress={close}>
              Done
            </Button>
          </View>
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
              className="h-full min-w-0 flex-1 web:outline-none"
              style={{
                color: colors.fg,
                fontFamily: fontFamily(500),
                fontSize: 17,
              }}
            />
            {text ? (
              <IconButton
                icon={X}
                label="Clear"
                color={colors.soft}
                onPress={() => {
                  setText("");
                }}
              />
            ) : null}
          </View>
        </View>
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-3 px-4 pt-3"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        >
          {!found ? (
            all()
          ) : found.length ? (
            <View className="-mt-px overflow-hidden rounded-[18px] border border-line bg-card">
              <TopicRows {...picking} tricks={found} />
            </View>
          ) : (
            <Text>Nothing found. Try another word, such as fractions.</Text>
          )}
        </ScrollView>
      </View>
    </Sheet>
  );
};
