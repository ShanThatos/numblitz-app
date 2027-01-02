import { useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIsLocked } from "~/api/lock";
import { problemsQuery } from "~/api/mathgen/generate";
import { useTrick } from "~/api/tricks";
import { MathProblem } from "~/api/types";
import NotFoundScreen from "~/app/+not-found";
import { Loading } from "~/components/ui/Loading";
import { Placeholder } from "~/components/ui/motion";
import useGoBack from "~/hooks/use-go-back";
import usePracticeDone from "~/hooks/use-practice-done";
import useStatusBar from "~/hooks/use-status-bar";
import { trickPath } from "~/lib/trickPage";
import { Redirect } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PracticeView, { PracticeHeader } from "./PracticeView";

const AT_A_TIME = 20;

const PracticePlaceholder = ({
  title,
  onLeave,
}: {
  title: string;
  onLeave: () => void;
}) => {
  useStatusBar("page");
  const { top } = useSafeAreaInsets();
  return (
    <View className="flex-1" style={{ paddingTop: top }}>
      <PracticeHeader title={title} onLeave={onLeave} />
      <Placeholder style={{ flex: 1 }}>
        <View className="mx-auto w-full max-w-[720px] flex-1 justify-center px-4">
          <View className="h-48 rounded-[22px] border border-line bg-card" />
        </View>
      </Placeholder>
    </View>
  );
};

interface PracticeScreenProps {
  category: string;
  model: string;
  first?: MathProblem[];
  onQuiz: () => void;
}

export default function PracticeScreen({
  category,
  model,
  first,
  onQuiz,
}: PracticeScreenProps) {
  const goBack = useGoBack(`/practice/${category}/${model}`);
  const { data: trick, isError: trickFailed, refetch } = useTrick(model);
  const isLocked = useIsLocked([trick]);
  const { onSolved, isOffList } = usePracticeDone(trick);

  const client = useQueryClient();
  const batches = useRef(0);
  const batchQuery = (number: number) =>
    problemsQuery(trick, AT_A_TIME, { use: "practice", number });
  const {
    data: problems = first,
    isError: problemsFailed,
    refetch: refetchProblems,
  } = useQuery({ ...batchQuery(0), enabled: !!trick && !first });
  const getMore = () => {
    batches.current += 1;
    return client.query(batchQuery(batches.current)).catch((error: unknown) => {
      console.error(error);
      return null;
    });
  };

  if (trick === null) return <NotFoundScreen />;
  if (trick && !problems && isLocked(trick))
    return <Redirect href={trickPath(trick)} />;
  if (!trick || !problems) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          parent="/"
          failed={problemsFailed || (trickFailed && !trick)}
          onRetry={() => {
            void (trick ? refetchProblems() : refetch());
          }}
        >
          <PracticePlaceholder title={trick?.title ?? ""} onLeave={goBack} />
        </Loading>
      </View>
    );
  }
  return (
    <PracticeView
      title={trick.title}
      trick={trick.name}
      problems={problems}
      typing={trick.typing}
      getMore={getMore}
      onSolved={onSolved}
      note={isOffList ? "This topic is off your list." : undefined}
      onQuiz={onQuiz}
      onLeave={goBack}
    />
  );
}
