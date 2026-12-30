import { useState } from "react";
import { FamilyWithTricks, useFamilies } from "~/api/families";
import { MOST_QUIZ_TOPICS, QuizTopic } from "~/api/prints";
import { LearnTab, TrickSummary, useTricks } from "~/api/tricks";
import { LEARN_TABS, TAB_NAMES } from "~/components/screens/home/LearnTabs";
import { useTopicSearch } from "~/components/screens/search/SearchResults";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { Drawer, Sheet, Turn } from "~/components/ui/motion";
import { PageScroll } from "~/components/ui/PageScroll";
import { CardsPlaceholder } from "~/components/ui/Placeholders";
import { fontFamily, Text } from "~/components/ui/Text";
import { TextBox } from "~/components/ui/TextBox";
import useBackCloses from "~/hooks/use-back-closes";
import useWideScreen from "~/hooks/use-wide-screen";
import { useLevel } from "~/lib/level";
import { hasMostTopics, QuizSize, roomIn, totalOf } from "~/lib/print/pick";
import { useColors } from "~/lib/theme";
import { areNumbers, groupTopics, labelOf } from "~/lib/topicGroups";
import { cn } from "~/lib/utils";
import { Check, ChevronDown, Search, X } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Choice } from "./Choice";

/** Such as "30 problems". */
export const countOf = (count: number) =>
  `${count.toString()} ${count === 1 ? "problem" : "problems"}`;

interface Picking {
  picked: QuizTopic[];
  size: QuizSize;
  onToggle: (name: string) => void;
}

/** Topics with a box to check. Under a heading their names are shorter. */
const TopicRows = ({
  tricks,
  picked,
  size,
  onToggle,
  isGrouped,
}: Picking & { tricks: TrickSummary[]; isGrouped?: boolean }) => {
  const colors = useColors();
  const isFull = hasMostTopics(picked) || roomIn(picked, size) <= 0;
  return tricks.map((trick) => {
    const { name, title } = trick;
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
        <Text className="flex-1 text-[17px] leading-6">
          {isGrouped ? labelOf(trick) : title}
        </Text>
      </Pressable>
    );
  });
};

/** Topics that are only a number, as on Learn. */
const NumberKeys = ({
  tricks,
  picked,
  size,
  onToggle,
}: Picking & { tricks: TrickSummary[] }) => {
  const isFull = hasMostTopics(picked) || roomIn(picked, size) <= 0;
  return (
    <View className="flex-row flex-wrap px-3 pb-3">
      {tricks.map((trick) => {
        const isPicked = picked.some(({ name }) => name === trick.name);
        const isOff = isFull && !isPicked;
        const label = labelOf(trick);
        return (
          <View
            key={trick.name}
            className={cn("p-1", label.length > 4 ? "w-1/2" : "w-1/4")}
          >
            <Pressable
              role="checkbox"
              aria-checked={isPicked}
              aria-label={trick.title}
              disabled={isOff}
              onPress={() => {
                onToggle(trick.name);
              }}
              className={cn(
                "h-[50px] items-center justify-center rounded-[14px] border-[1.5px] active:opacity-70",
                isPicked ? "border-strong bg-strong" : "border-line bg-page",
                isOff && "opacity-50",
              )}
            >
              <Text
                className={cn(
                  "text-[19px] leading-6 font-bold",
                  isPicked && "text-onstrong",
                )}
              >
                {label}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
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
      {families.map(({ name, title, about, tricks }, i) => {
        const isOpen = open === name;
        const count = tricks.filter((trick) =>
          picking.picked.some((topic) => topic.name === trick.name),
        ).length;
        return (
          <View key={name} className={i ? "border-t border-line" : ""}>
            <Pressable
              role="button"
              aria-expanded={isOpen}
              aria-label={
                count ? `${title}, ${count.toString()} picked` : title
              }
              className="min-h-[54px] flex-row items-center gap-2 py-2 pl-4 pr-3.5 active:opacity-70"
              onPress={() => {
                setOpen(isOpen ? undefined : name);
              }}
            >
              <View className="flex-1">
                <Text className="text-[17px] leading-6 font-semibold">
                  {title}
                </Text>
                {!isOpen && (
                  <Text className="text-sm leading-[18px] text-soft">
                    {about}
                  </Text>
                )}
              </View>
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
              {groupTopics(tricks).map(({ section, topics }) => (
                <View key={section}>
                  {section && (
                    <Text
                      role="heading"
                      aria-level={3}
                      className="border-t border-line px-4 pb-2 pt-3 text-[15px] leading-5 text-soft font-semibold"
                    >
                      {section}
                    </Text>
                  )}
                  {areNumbers(topics) ? (
                    <NumberKeys {...picking} tricks={topics} />
                  ) : (
                    <TopicRows {...picking} isGrouped tricks={topics} />
                  )}
                </View>
              ))}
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
  const { picked, size } = picking;
  const most = MOST_QUIZ_TOPICS.toString();
  const count = picked.length.toString();
  // One line on a phone too, so that nothing moves below it.
  const about = !picked.length
    ? `Up to ${most} for one quiz`
    : hasMostTopics(picked)
      ? `${count} topics, the most for one quiz`
      : roomIn(picked, size) <= 0
        ? `${size.most.toString()} problems, the most for one quiz`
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
              ? "Show Middle School Topics Too"
              : "Show Only Elementary Topics"}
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
          wide && "web:rounded-[22px] web:border web:border-line",
        )}
        style={{ paddingTop: insets.top }}
      >
        <View className="gap-3 border-b border-line px-4 pb-3 pt-3">
          <View className="min-h-[50px] flex-row items-center gap-3">
            <View className="flex-1">
              <Text role="heading" aria-level={2} className="text-xl font-bold">
                Pick Topics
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
        <PageScroll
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
        </PageScroll>
      </View>
    </Sheet>
  );
};
