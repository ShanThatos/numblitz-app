import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  MOST_QUIZ_TOPICS,
  PrintedQuiz,
  QuizTopic,
  useMakePrint,
} from "~/api/prints";
import { messageFor } from "~/api/tournaments";
import { useTricks } from "~/api/tricks";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { fontFamily, Text } from "~/components/ui/Text";
import { TextBox } from "~/components/ui/TextBox";
import { useLevel } from "~/lib/level";
import { download } from "~/lib/print/download";
import { drawFile } from "~/lib/print/draw";
import { makeFiles } from "~/lib/print/files";
import {
  hasMostTopics,
  nextCount,
  roomIn,
  setCount,
  STEP,
  toggleTopic,
  totalOf,
} from "~/lib/print/pick";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Minus, Plus, Trash2 } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Choice, LEVEL_OPTIONS } from "./Choice";
import { savePdf } from "./save";
import { countOf, TopicPicker } from "./TopicPicker";

import type { PaperTopic } from "~/lib/print/quiz";

const ORDERS = [
  ["topics", "Topic by topic"],
  ["shuffled", "Shuffled"],
] as const;

/** How many problems of one topic: typed, or with the buttons beside it. */
const Count = ({
  title,
  count,
  room,
  onChange,
  onRemove,
}: {
  title: string;
  count: number;
  /** How many more fit. */
  room: number;
  onChange: (count: number) => void;
  onRemove: () => void;
}) => {
  const colors = useColors();
  // While someone types, the box can be empty or too high.
  const [typed, setTyped] = useState<string>();
  const step = (up: boolean) => {
    setTyped(undefined);
    onChange(nextCount(count, up));
  };
  return (
    <View className="flex-row items-center">
      {count <= STEP ? (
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
            step(false);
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
          step(true);
        }}
      />
    </View>
  );
};

export interface QuizChoice {
  topics: QuizTopic[];
  order: "topics" | "shuffled";
}

/** For members: problems of the topics they pick. */
export const CustomQuiz = ({
  choice: { topics, order },
  onChange,
}: {
  /** Kept by the page, so that a look at the tests doesn't lose it. */
  choice: QuizChoice;
  onChange: (change: (now: QuizChoice) => QuizChoice) => void;
}) => {
  const colors = useColors();
  const { data: tricks } = useTricks();
  // The same as on Learn, where it also says which topics show.
  const { level, setLevel } = useLevel();
  const setTopics = (change: (now: QuizTopic[]) => QuizTopic[]) => {
    onChange((now) => ({ ...now, topics: change(now.topics) }));
  };
  const [isPicking, setIsPicking] = useState(false);
  const make = useMakePrint();
  const print = useMutation({
    mutationFn: async () => {
      const quiz = await make.mutateAsync({
        topics,
        level,
        shuffled: order === "shuffled",
      });
      const { test: pdf } = await makeFiles(quiz.id);
      if (pdf) savePdf("test", quiz, pdf);
    },
  });
  const room = roomIn(topics);
  const isFull = hasMostTopics(topics);
  const toggle = (name: string) => {
    setTopics((now) => toggleTopic(now, name));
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
    <View className="gap-3">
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
                  onChange={(next) => {
                    setTopics((now) => setCount(now, name, next));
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
              {isFull ? "Change topics" : "Add topics"}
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
          <Text className="text-lg leading-7">
            {`Practice up to ${MOST_QUIZ_TOPICS.toString()} topics you choose. The quiz comes with explanations and an answer key.`}
          </Text>
          {school}
          <Button
            onPress={() => {
              setIsPicking(true);
            }}
          >
            Pick topics
          </Button>
        </>
      )}
      <TopicPicker
        open={isPicking}
        onClose={() => {
          setIsPicking(false);
        }}
        picked={topics}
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
      {topics.length > 0 && (
        <Button
          loading={print.isPending}
          onPress={() => {
            print.mutate();
          }}
        >
          Print a new quiz
        </Button>
      )}
      <Problem>{print.error ? messageFor(print.error) : ""}</Problem>
    </View>
  );
};

/** For everyone else: one ready-made quiz, the same for all. */
export const SampleQuiz = () => {
  const save = useMutation({
    mutationFn: async () => {
      const { default: sample } = await import("~/lib/print/samples/quiz.json");
      const { topics, ...quiz } = sample.quiz;
      const pdf = await drawFile(
        "all",
        { ...quiz, topics } as unknown as PrintedQuiz,
        sample.topics as unknown as PaperTopic[],
      );
      download("quiz-sample", pdf);
    },
  });
  return (
    <View className="gap-3">
      <Text className="text-lg leading-7">
        {`Members pick up to ${MOST_QUIZ_TOPICS.toString()} topics and how many problems of each. The quiz comes with their explanations and an answer key.`}
      </Text>
      <Button
        loading={save.isPending}
        onPress={() => {
          save.mutate();
        }}
      >
        Print a free sample
      </Button>
      <Problem>{save.error ? messageFor(save.error) : ""}</Problem>
    </View>
  );
};
