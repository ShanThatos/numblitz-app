import { useMutation } from "@tanstack/react-query";
import { MOST_QUIZ_TOPICS, PrintedQuiz, useMakePrint } from "~/api/prints";
import { messageFor } from "~/api/tournaments";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { useLevel } from "~/lib/level";
import { download } from "~/lib/print/download";
import { drawFile } from "~/lib/print/draw";
import { makeFiles } from "~/lib/print/files";
import { PAPER } from "~/lib/print/pick";
import { View } from "react-native";
import { QuizChoice, QuizPicker } from "./QuizPicker";
import { savePdf } from "./save";

import type { PaperTopic } from "~/lib/print/quiz";

/** For members: problems of the topics they pick. */
export const CustomQuiz = ({
  choice,
  onChange,
}: {
  /** Kept by the page, so that a look at the tests doesn't lose it. */
  choice: QuizChoice;
  onChange: (change: (now: QuizChoice) => QuizChoice) => void;
}) => {
  const { topics, order } = choice;
  const { level } = useLevel();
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
  return (
    <View className="gap-3">
      <QuizPicker
        choice={choice}
        onChange={onChange}
        size={PAPER}
        about={`Practice up to ${MOST_QUIZ_TOPICS.toString()} topics you choose. The quiz comes with explanations and an answer key.`}
      />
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
