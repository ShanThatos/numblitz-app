import { useState } from "react";
import { QuizTopic } from "~/api/prints";
import { useTricks } from "~/api/tricks";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { fontFamily, Text } from "~/components/ui/Text";
import { TextBox } from "~/components/ui/TextBox";
import { useBusy } from "~/lib/busy";
import { useLevel } from "~/lib/level";
import {
  hasMostTopics,
  nextCount,
  QuizSize,
  roomIn,
  setCount,
  toggleTopic,
  totalOf,
} from "~/lib/print/pick";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Minus, Plus, Trash2 } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Choice, LEVEL_OPTIONS } from "./Choice";
import { countOf, TopicPicker } from "./TopicPicker";

const ORDERS = [
  ["topics", "Topic by Topic"],
  ["shuffled", "Shuffled"],
] as const;

/** How many problems of one topic: typed, or with the buttons beside it. */
const Count = ({
  title,
  count,
  room,
  step,
  onChange,
  onRemove,
}: {
  title: string;
  count: number;
  /** How many more fit. */
  room: number;
  step: number;
  onChange: (count: number) => void;
  onRemove: () => void;
}) => {
  const colors = useColors();
  // While someone types, the box can be empty or too high.
  const [typed, setTyped] = useState<string>();
  const move = (up: boolean) => {
    setTyped(undefined);
    onChange(nextCount(count, up, step));
  };
  return (
    <View className="flex-row items-center">
      {count <= step ? (
        <IconButton
          icon={Trash2}
          label={`Take out ${title}`}
          color={colors.soft}
          onPress={onRemove}
        />
      ) : (
        <IconButton
          icon={Minus}
          label={`Fewer problems of ${title}`}
          onPress={() => {
            move(false);
          }}
        />
      )}
      <TextBox
        aria-label={`Problems of ${title}`}
        inputMode="numeric"
        maxLength={2}
        // Empties when it is tapped, because selecting the old number is unreliable on phones.
        placeholder={count.toString()}
        placeholderTextColor={colors.soft}
        onFocus={() => {
          setTyped("");
        }}
        value={typed ?? count.toString()}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, "");
          setTyped(digits);
          if (Number(digits)) onChange(Number(digits));
        }}
        onBlur={() => {
          setTyped(undefined);
        }}
        className="h-11 w-12 rounded-xl border border-line bg-page text-center focus:border-tick web:outline-none"
        style={{ color: colors.fg, fontFamily: fontFamily(600), fontSize: 17 }}
      />
      <IconButton
        icon={Plus}
        label={`More problems of ${title}`}
        disabled={room <= 0}
        className={room <= 0 ? "opacity-30" : ""}
        onPress={() => {
          move(true);
        }}
      />
    </View>
  );
};

export interface QuizChoice {
  topics: QuizTopic[];
  order: "topics" | "shuffled";
}

/** What goes into a custom quiz, on paper or on screen. */
export const QuizPicker = ({
  choice: { topics, order },
  onChange,
  size,
  about,
}: {
  choice: QuizChoice;
  onChange: (change: (now: QuizChoice) => QuizChoice) => void;
  size: QuizSize;
  /** Until something is picked. */
  about: string;
}) => {
  useBusy(topics.length > 0);
  const colors = useColors();
  const { data: tricks } = useTricks();
  // The same as on Learn, where it also says which topics show.
  const { level, setLevel } = useLevel();
  const setTopics = (change: (now: QuizTopic[]) => QuizTopic[]) => {
    onChange((now) => ({ ...now, topics: change(now.topics) }));
  };
  const [isPicking, setIsPicking] = useState(false);
  const room = roomIn(topics, size);
  const isFull = hasMostTopics(topics);
  const toggle = (name: string) => {
    setTopics((now) => toggleTopic(now, name, size));
  };
  const school = (
    <Choice
      label="School"
      options={LEVEL_OPTIONS}
      value={level}
      onChange={setLevel}
    />
  );
  return (
    <>
      {topics.length > 0 && school}
      {topics.length > 0 ? (
        <View className="overflow-hidden rounded-[18px] border border-line bg-card">
          {topics.map(({ name, count }) => {
            const title =
              tricks?.find((trick) => trick.name === name)?.title ?? name;
            return (
              <View
                key={name}
                className="flex-row items-center gap-2 border-b border-line py-2 pl-4 pr-1"
              >
                <Text className="flex-1 text-[17px] leading-6">{title}</Text>
                <Count
                  title={title}
                  count={count}
                  room={room}
                  step={size.step}
                  onChange={(next) => {
                    setTopics((now) => setCount(now, name, next, size));
                  }}
                  onRemove={() => {
                    toggle(name);
                  }}
                />
              </View>
            );
          })}
          <Pressable
            role="button"
            className="min-h-[52px] flex-row items-center gap-2 px-4 active:opacity-70 web:-outline-offset-2"
            onPress={() => {
              setIsPicking(true);
            }}
          >
            {!isFull && <Plus size={20} strokeWidth={2.4} color={colors.fg} />}
            <Text className="flex-1 text-[17px] font-semibold">
              {isFull ? "Change Topics" : "Add Topics"}
            </Text>
            <Text
              className={cn(
                "pr-1 text-[15px]",
                room > 0 ? "text-soft" : "font-semibold",
              )}
            >
              {`${countOf(totalOf(topics))}${room > 0 ? "" : " (the most)"}`}
            </Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Text className="text-lg leading-7">{about}</Text>
          {school}
          <Button
            onPress={() => {
              setIsPicking(true);
            }}
          >
            Pick Topics
          </Button>
        </>
      )}
      <TopicPicker
        open={isPicking}
        onClose={() => {
          setIsPicking(false);
        }}
        picked={topics}
        size={size}
        onToggle={toggle}
      />
      {topics.length > 1 && (
        <Choice
          label="Order"
          options={ORDERS}
          value={order}
          onChange={(next) => {
            onChange((now) => ({ ...now, order: next }));
          }}
        />
      )}
    </>
  );
};
