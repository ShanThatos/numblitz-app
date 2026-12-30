import { useMutation } from "@tanstack/react-query";
import { useMaySell } from "~/api/membership";
import { MOST_QUIZ_TOPICS, NewPrint, PrintedQuiz } from "~/api/prints";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { useLevel } from "~/lib/level";
import { download } from "~/lib/print/download";
import { drawFile } from "~/lib/print/draw";
import { PAPER } from "~/lib/print/pick";
import { View } from "react-native";
import { Failure } from "./Failure";
import { QuizChoice, QuizPicker } from "./QuizPicker";

import type { PaperTopic } from "~/lib/print/quiz";

/** For members: problems of the topics they pick. */
export const CustomQuiz = ({
  choice,
  onChange,
  isMaking,
  error,
  onMake,
}: {
  /** Kept by the page, so that a look at the tests doesn't lose it. */
  choice: QuizChoice;
  onChange: (change: (now: QuizChoice) => QuizChoice) => void;
  isMaking: boolean;
  error: Error | null;
  onMake: (quiz: NewPrint) => void;
}) => {
  const { topics, order } = choice;
  const { level } = useLevel();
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
          loading={isMaking}
          onPress={() => {
            onMake({ topics, level, shuffled: order === "shuffled" });
          }}
        >
          Print a New Quiz
        </Button>
      )}
      <Failure error={error} />
    </View>
  );
};

/** For everyone else: one ready-made quiz, the same for all. */
export const SampleQuiz = () => {
  // An app that can't sell the membership doesn't speak of it.
  const maySell = useMaySell();
  const save = useMutation({
    mutationFn: async () => {
      const { default: sample } = await import("~/lib/print/samples/quiz.json");
      const { topics, ...quiz } = sample.quiz;
      const pdf = await drawFile(
        "all",
        { ...quiz, topics } as unknown as PrintedQuiz,
        sample.topics as unknown as PaperTopic[],
      );
      await download("quiz-sample", pdf);
    },
  });
  return (
    <View className="gap-3">
      <Text className="text-lg leading-7">
        {`${maySell ? `Members pick up to ${MOST_QUIZ_TOPICS.toString()} topics and how many problems of each. ` : ""}The quiz comes with explanations of its topics and an answer key.`}
      </Text>
      <Button
        loading={save.isPending}
        onPress={() => {
          save.mutate();
        }}
      >
        Print a Free Sample
      </Button>
      <Failure error={save.error} />
    </View>
  );
};
