import { useCallback } from "react";
import {
  finishCustomQuiz,
  saveCustomQuiz,
  startCustomQuiz,
} from "~/api/customQuizzes";
import {
  AnswerKeeper,
  TestScreen,
} from "~/components/screens/tournament/TestScreen";
import { useLocalSearchParams } from "expo-router";

const KEEPER: AnswerKeeper = {
  save: saveCustomQuiz,
  finish: finishCustomQuiz,
  results: (entry) => `/custom-quiz/results?entry=${entry}`,
};

/** Without a clock. Leaving keeps the answers. */
export default function TakeCustomQuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const start = useCallback(() => startCustomQuiz(id), [id]);
  return (
    <TestScreen
      title="Custom quiz"
      start={start}
      keeper={KEEPER}
      parent={`/custom-quiz?id=${id}`}
    />
  );
}
