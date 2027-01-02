import { useCustomQuizzes } from "~/api/customQuizzes";
import { useTricks } from "~/api/tricks";
import { QuizPage } from "~/components/screens/customQuiz/QuizPage";
import { quizRows } from "~/components/screens/tests/rows";
import { LinkRows } from "~/components/ui/LinkRows";
import { Loading } from "~/components/ui/Loading";

export default function AllQuizzesScreen() {
  const { data: quizzes, isError, refetch } = useCustomQuizzes();
  const { data: tricks } = useTricks();
  return (
    <QuizPage title="Your Custom Quizzes">
      {quizzes ? (
        <LinkRows rows={quizRows(quizzes, tricks)} />
      ) : (
        <Loading failed={isError} onRetry={() => void refetch()} />
      )}
    </QuizPage>
  );
}
