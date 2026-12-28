import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  MOST_QUIZ_PROBLEMS,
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
import { download } from "~/lib/print/download";
import { drawFile } from "~/lib/print/draw";
import { makeFiles } from "~/lib/print/files";
import {
  nextCount,
  roomIn,
  setCount,
  toggleTopic,
  totalOf,
} from "~/lib/print/pick";
import { useColors } from "~/lib/theme";
import { Minus, Plus, X } from "lucide-react-native";
import { View } from "react-native";
import { Choice } from "./Choice";
import { savePdf } from "./save";
import { TopicPicker } from "./TopicPicker";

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
}: {
  title: string;
  count: number;
  /** How many more fit. */
  room: number;
  onChange: (count: number) => void;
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
      <IconButton
        icon={Minus}
        label={`Fewer problems of ${title}`}
        disabled={count <= 1}
        className={count <= 1 ? "opacity-30" : ""}
        onPress={() => {
          step(false);
        }}
      />
      <TextBox
        aria-label={`Problems of ${title}`}
        inputMode="numeric"
        maxLength={2}
        selectTextOnFocus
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

/** For members: problems of the topics they pick. */
export const CustomQuiz = () => {
  const colors = useColors();
  const { data: tricks } = useTricks();
  const [topics, setTopics] = useState<QuizTopic[]>([]);
  const [order, setOrder] = useState<"topics" | "shuffled">("topics");
  const make = useMakePrint();
  const print = useMutation({
    mutationFn: async () => {
      const quiz = await make.mutateAsync({
        topics,
        shuffled: order === "shuffled",
      });
      const { test: pdf } = await makeFiles(quiz.id);
      if (pdf) savePdf("test", quiz, pdf);
    },
  });
  const room = roomIn(topics);
  const toggle = (name: string) => {
    setTopics((now) => toggleTopic(now, name));
  };
  return (
    <View className="gap-3">
      <Text className="text-lg leading-7">
        Pick topics. The quiz comes with their explanations and an answer key.
      </Text>
      <TopicPicker picked={topics} onToggle={toggle} />
      <View className="gap-3 pt-3">
        <View className="flex-row items-baseline justify-between gap-3">
          <Text role="heading" aria-level={2} className="text-xl font-bold">
            Your quiz
          </Text>
          <Text className="text-[15px] text-soft">
            {`${totalOf(topics).toString()} of ${MOST_QUIZ_PROBLEMS.toString()} problems`}
          </Text>
        </View>
        {topics.length > 0 ? (
          <View className="overflow-hidden rounded-[18px] border border-line bg-card">
            {topics.map(({ name, count }, i) => {
              const title =
                tricks?.find((trick) => trick.name === name)?.title ?? name;
              return (
                <View
                  key={name}
                  className={`flex-row items-center gap-1 py-1.5 pl-4 pr-1 ${i ? "border-t border-line" : ""}`}
                >
                  <Text className="flex-1 text-[17px] leading-6">{title}</Text>
                  <Count
                    title={title}
                    count={count}
                    room={room}
                    onChange={(next) => {
                      setTopics((now) => setCount(now, name, next));
                    }}
                  />
                  <IconButton
                    icon={X}
                    label={`Take out ${title}`}
                    color={colors.soft}
                    onPress={() => {
                      toggle(name);
                    }}
                  />
                </View>
              );
            })}
          </View>
        ) : (
          <Text className="text-soft">The topics you pick show up here.</Text>
        )}
        {topics.length > 1 && (
          <Choice
            label="Order"
            options={ORDERS}
            value={order}
            onChange={setOrder}
          />
        )}
        <Button
          loading={print.isPending}
          disabled={!topics.length || print.isPending}
          onPress={() => {
            print.mutate();
          }}
        >
          Print a new quiz
        </Button>
        <Problem>{print.error ? messageFor(print.error) : ""}</Problem>
      </View>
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
        Members pick topics and how many problems of each. The quiz comes with
        their explanations and an answer key.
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
