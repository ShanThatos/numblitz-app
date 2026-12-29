import { useState } from "react";
import { MOST_SCREEN_PROBLEMS, useSaveCustomQuiz } from "~/api/customQuizzes";
import { MOST_QUIZ_TOPICS } from "~/api/prints";
import { useProgress } from "~/api/progress";
import { messageFor } from "~/api/tournaments";
import { QuizPage } from "~/components/screens/customQuiz/QuizPage";
import { QuizChoice, QuizPicker } from "~/components/screens/print/QuizPicker";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { useLevel } from "~/lib/level";
import { SCREEN } from "~/lib/print/pick";
import { Redirect, useRouter } from "expo-router";
import { View } from "react-native";

/** For members, or a parent who prepares a quiz for later (the owner's wish). */
export default function NewCustomQuizScreen() {
  const router = useRouter();
  const { data: progress } = useProgress();
  const [choice, setChoice] = useState<QuizChoice>({
    topics: [],
    order: "topics",
  });
  const { level } = useLevel();
  const save = useSaveCustomQuiz();
  const add = (isNow: boolean) => {
    save.mutate(
      {
        topics: choice.topics,
        level,
        shuffled: choice.order === "shuffled",
      },
      {
        onSuccess: ({ id }) => {
          // Its page either way, so that leaving the quiz leads there.
          router.replace(`/custom-quiz?id=${id}`);
          if (isNow) router.push(`/custom-quiz/take?id=${id}`);
        },
      },
    );
  };
  if (progress?.member === false)
    return (
      <Redirect href={progress.needs_student ? "/parent/ask" : "/membership"} />
    );
  return (
    <QuizPage title="New Custom Quiz">
      <View className="gap-3">
        <QuizPicker
          choice={choice}
          onChange={setChoice}
          size={SCREEN}
          about={`Pick up to ${MOST_QUIZ_TOPICS.toString()} topics, with up to ${MOST_SCREEN_PROBLEMS.toString()} problems in all. You can take the quiz again anytime, with new problems.`}
        />
        {choice.topics.length > 0 && (
          <>
            <Button
              disabled={save.isPending}
              onPress={() => {
                add(true);
              }}
            >
              Start Now
            </Button>
            <Button
              look="outline"
              disabled={save.isPending}
              onPress={() => {
                add(false);
              }}
            >
              Save for Later
            </Button>
          </>
        )}
        <Problem>{save.error ? messageFor(save.error) : ""}</Problem>
      </View>
    </QuizPage>
  );
}
