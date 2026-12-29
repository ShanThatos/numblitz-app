import { useState } from "react";
import {
  CustomQuiz,
  useCustomQuizzes,
  useDeleteCustomQuiz,
} from "~/api/customQuizzes";
import { messageFor } from "~/api/tournaments";
import { useTricks } from "~/api/tricks";
import { QuizPage } from "~/components/screens/customQuiz/QuizPage";
import { countOf } from "~/components/screens/print/TopicPicker";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { LinkRows } from "~/components/ui/LinkRows";
import { Loading } from "~/components/ui/Loading";
import { StepsPlaceholder } from "~/components/ui/Placeholders";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import { scoreOf } from "~/lib/customQuiz";
import { totalOf } from "~/lib/print/pick";
import { cn } from "~/lib/utils";
import { useLocalSearchParams, useRouter } from "expo-router";
import { DateTime } from "luxon";
import { View } from "react-native";

const Delete = ({ id }: { id: string }) => {
  const goBack = useGoBack("/tests");
  const [isAsking, setIsAsking] = useState(false);
  const remove = useDeleteCustomQuiz();
  if (!isAsking) {
    return (
      <Button
        look="outline"
        onPress={() => {
          setIsAsking(true);
        }}
      >
        Delete quiz
      </Button>
    );
  }
  return (
    <View role="alert" className="gap-2.5">
      <Text>Delete this quiz and its scores? You can’t undo this.</Text>
      <View className="flex-row gap-2">
        <Button
          small
          look="danger"
          loading={remove.isPending}
          onPress={() => {
            remove.mutate(id, { onSuccess: goBack });
          }}
        >
          Delete
        </Button>
        <Button
          small
          look="outline"
          disabled={remove.isPending}
          onPress={() => {
            setIsAsking(false);
          }}
        >
          Keep
        </Button>
      </View>
      <Problem>{remove.error ? messageFor(remove.error) : ""}</Problem>
    </View>
  );
};

/** The latest are enough to see how it goes. */
const SHOWN = 5;

const Quiz = ({ id, topics, taken }: CustomQuiz) => {
  const router = useRouter();
  const { data: tricks } = useTricks();
  const [isAll, setIsAll] = useState(false);
  const finished = taken.filter((x) => x.finished);
  return (
    <>
      <View className="overflow-hidden rounded-[18px] border border-line bg-card">
        {topics.map(({ name, count }, i) => (
          <View
            key={name}
            className={cn(
              "min-h-[50px] flex-row items-center gap-3 px-4 py-2",
              i > 0 && "border-t border-line",
            )}
          >
            <Text className="flex-1 text-[17px] leading-6">
              {tricks?.find((trick) => trick.name === name)?.title ?? name}
            </Text>
            <Text className="text-[15px] text-soft">{countOf(count)}</Text>
          </View>
        ))}
      </View>
      <Button
        onPress={() => {
          router.push(`/custom-quiz/take?id=${id}`);
        }}
      >
        {finished.length < taken.length
          ? "Continue"
          : `Start, ${countOf(totalOf(topics))}`}
      </Button>
      {finished.length > 0 && (
        <View className="gap-2.5">
          <Text role="heading" aria-level={2} className="text-xl font-bold">
            Past scores
          </Text>
          <LinkRows
            rows={(isAll ? finished : finished.slice(0, SHOWN)).map((x) => ({
              key: x.entry,
              title: DateTime.fromISO(x.started_at).toFormat("LLLL d, h:mm a"),
              value: scoreOf(x),
              href: `/custom-quiz/results?entry=${x.entry}`,
            }))}
          />
          {!isAll && finished.length > SHOWN && (
            <Button
              look="outline"
              onPress={() => {
                setIsAll(true);
              }}
            >
              {`See all ${finished.length.toString()}`}
            </Button>
          )}
        </View>
      )}
      <Delete id={id} />
    </>
  );
};

/** One that was saved: to take it, see how it went before, or delete it. */
export default function CustomQuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: quizzes, isError, isFetching, refetch } = useCustomQuizzes();
  const quiz = quizzes?.find((x) => x.id === id);
  return (
    <QuizPage title="Custom quiz">
      {quiz ? (
        <Quiz {...quiz} />
      ) : quizzes && !isFetching ? (
        <Text className="text-lg leading-7">This quiz was deleted.</Text>
      ) : (
        <Loading failed={isError} onRetry={() => void refetch()}>
          <StepsPlaceholder />
        </Loading>
      )}
    </QuizPage>
  );
}
