import { usePracticeQuizScore } from "~/api/scores";
import { useTricks } from "~/api/tricks";
import { PracticeQuizScoreResult } from "~/api/types";
import { useSession } from "~/components/contexts/session";
import ResultsView from "~/components/screens/results/ResultsView";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import { ACCOUNT } from "~/lib/account";
import { trickPath } from "~/lib/trickPage";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { DateTime } from "luxon";
import { View } from "react-native";

export default function PastQuizScreen() {
  const router = useRouter();
  const wide = useWideScreen();
  const goBack = useGoBack("/progress");
  const { session, loading } = useSession();
  const id = parseInt(useLocalSearchParams<{ id: string }>().id);
  const { data, isError, refetch } = usePracticeQuizScore(id);
  const { data: tricks } = useTricks();

  if (!loading && !session) return <Redirect href={ACCOUNT} />;
  if (!data) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          parent="/progress"
          failed={isError}
          onRetry={() => void refetch()}
        />
      </View>
    );
  }

  const { created_at: createdAt, model_id: trickId, result } = data.data;
  const {
    problems,
    answers,
    time,
    times,
    timed = true,
  } = result as unknown as PracticeQuizScoreResult;
  const trick = tricks?.find((trick) => trick.id === trickId);
  return (
    <ResultsView
      title={trick?.title ?? "Quiz"}
      trick={trick?.name}
      problems={problems}
      answers={answers}
      time={timed ? time : undefined}
      times={timed ? times : undefined}
      timeRanOut={timed && answers.length < problems.length}
      note={DateTime.fromISO(createdAt).toLocaleString(DateTime.DATETIME_MED)}
      onClose={goBack}
      footer={
        trick && (
          <Button
            look={wide ? "deep" : "strong"}
            onPress={() => {
              router.push(trickPath(trick));
            }}
          >
            See the Steps
          </Button>
        )
      }
    />
  );
}
