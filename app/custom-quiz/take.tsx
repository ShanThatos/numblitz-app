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

export default function TakeCustomQuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <TestScreen
      id={id}
      title="Custom Quiz"
      start={() => startCustomQuiz(id)}
      keeper={KEEPER}
      parent={`/custom-quiz?id=${id}`}
    />
  );
}
