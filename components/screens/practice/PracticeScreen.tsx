import { useCallback, useEffect, useRef, useState } from "react";
import { useIsLocked } from "~/api/lock";
import { useGenerateModelProblems } from "~/api/mathgen/generate";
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
  /** To begin with, such as the ones missed in a quiz. New ones follow. */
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
  const isForMembers = !!trick?.for_members;
  const { onSolved, isOffList } = usePracticeDone(trick);

  const generateProblems = useGenerateModelProblems();
  const getMore = useCallback(async () => {
    try {
      const { problems } = await generateProblems(
        model,
        AT_A_TIME,
        isForMembers,
      );
      return problems?.length ? problems : null;
    } catch (error) {
      console.error(error);
      return null;
    }
  }, [generateProblems, isForMembers, model]);

  const [problems, setProblems] = useState(first);
  const [failed, setFailed] = useState(false);
  // Only the newest request counts, as the page can change to another topic.
  const latestRequest = useRef<symbol | null>(null);
  const load = useCallback(async () => {
    const request = Symbol();
    latestRequest.current = request;
    const problems = await getMore();
    if (latestRequest.current !== request) return;
    if (problems) setProblems(problems);
    else setFailed(true);
  }, [getMore]);
  const needsProblems = !!trick && !problems;
  useEffect(() => {
    // Every state change in it happens after the problems arrive.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (needsProblems) void load();
    return () => {
      latestRequest.current = null;
    };
  }, [load, needsProblems]);

  if (trick === null) return <NotFoundScreen />;
  // Its page says how to get in.
  if (trick && !problems && isLocked(trick))
    return <Redirect href={trickPath(trick)} />;
  if (!trick || !problems) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          parent="/"
          failed={failed || (trickFailed && !trick)}
          onRetry={() => {
            setFailed(false);
            if (trick) void load();
            else void refetch();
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
