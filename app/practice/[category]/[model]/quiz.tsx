import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useIsLocked } from "~/api/lock";
import { problemsQuery } from "~/api/mathgen/generate";
import { useBestScores } from "~/api/scores";
import { useTrick } from "~/api/tricks";
import { MathProblem } from "~/api/types";
import NotFoundScreen from "~/app/+not-found";
import PracticeScreen from "~/components/screens/practice/PracticeScreen";
import { QuizPlaceholder } from "~/components/screens/quiz/QuizPlaceholder";
import QuizView, { QuizResult } from "~/components/screens/quiz/QuizView";
import QuizResults from "~/components/screens/results/QuizResults";
import { Loading } from "~/components/ui/Loading";
import useGoBack from "~/hooks/use-go-back";
import {
  forgetResults,
  keepResults,
  Quiz,
  takeKeptResults,
} from "~/lib/quiz/keptResults";
import { trickPath } from "~/lib/trickPage";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

const PROBLEM_COUNT = 20;
const UNTIMED_QUIZ_COUNT = 10;
const QUIZ_MS = 5 * 60 * 1000;

interface Address {
  category: string;
  model: string;
}

export default function QuizRoute() {
  const { category, model, clock } = useLocalSearchParams<{
    category: string;
    model: string;
    clock?: string;
  }>();
  const router = useRouter();
  if (clock !== "off") return <QuizScreen {...{ category, model }} />;
  return (
    <PracticeScreen
      key={model}
      {...{ category, model }}
      onQuiz={() => {
        router.replace({
          pathname: "/practice/[category]/[model]/quiz",
          params: { category, model },
        });
      }}
    />
  );
}

function QuizScreen({ category, model }: Address) {
  const router = useRouter();
  const goBack = useGoBack(`/practice/${category}/${model}`);

  const { data: trick, isError: trickFailed, refetch } = useTrick(model);
  const isLocked = useIsLocked([trick]);
  const { data: best } = useBestScores();
  const oldBest = trick ? best?.[trick.id] : undefined;

  const [kept] = useState(takeKeptResults);
  const [keptModel] = useState(model);
  const [quiz, setQuiz] = useState<Quiz | null>(kept?.quiz ?? null);
  const [result, setResult] = useState<(QuizResult & { time: number }) | null>(
    kept?.result ?? null,
  );
  const [isSaved, setIsSaved] = useState(kept?.isSaved ?? false);
  useEffect(() => {
    if (quiz && result) keepResults({ quiz, result, isSaved });
    else forgetResults();
  }, [isSaved, quiz, result]);
  useEffect(() => forgetResults, []);
  const [missed, setMissed] = useState<MathProblem[]>();

  // A clock starts with the problems, so everything else has to be here first.
  const timed = !!trick?.timed;
  const [number, setNumber] = useState(kept?.quiz.number ?? 1);
  const isKept = kept?.quiz.number === number && keptModel === model;
  const {
    data: problems,
    dataUpdatedAt: startedAt,
    isError: problemsFailed,
    refetch: refetchProblems,
  } = useQuery({
    ...problemsQuery(trick, timed ? PROBLEM_COUNT : UNTIMED_QUIZ_COUNT, {
      use: "quiz",
      number,
    }),
    enabled: !!trick && !isKept,
  });
  if (problems && quiz?.problems !== problems) {
    setQuiz({ number, problems, timed, startedAt, oldBest });
    setResult(null);
  }

  const startAgain = () => {
    setQuiz(null);
    setResult(null);
    setIsSaved(false);
    setNumber(number + 1);
  };

  if (trick === null) return <NotFoundScreen />;
  if (trick && !quiz && isLocked(trick))
    return <Redirect href={trickPath(trick)} />;
  if (!trick || !quiz) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          parent="/"
          failed={problemsFailed || (trickFailed && !trick)}
          onRetry={() => {
            void (trick ? refetchProblems() : refetch());
          }}
        >
          <QuizPlaceholder onLeave={goBack} />
        </Loading>
      </View>
    );
  }

  if (missed) {
    return (
      <PracticeScreen
        {...{ category, model }}
        first={missed}
        onQuiz={() => {
          setMissed(undefined);
          startAgain();
        }}
      />
    );
  }

  const hasClock = quiz.timed;
  const elapsed = () => {
    const passed = Date.now() - quiz.startedAt;
    return (hasClock ? Math.min(passed, QUIZ_MS) : passed) / 1000;
  };

  if (!result) {
    return (
      <QuizView
        key={quiz.number}
        title={trick.title}
        problems={quiz.problems}
        typing={trick.typing}
        endsAt={hasClock ? quiz.startedAt + QUIZ_MS : undefined}
        onFinish={(result) => {
          setResult({ ...result, time: elapsed() });
        }}
        onLeave={goBack}
      />
    );
  }

  return (
    <QuizResults
      key={quiz.number}
      trick={trick}
      oldBest={quiz.oldBest}
      startedAt={quiz.startedAt}
      problems={quiz.problems}
      answers={result.answers}
      times={result.times}
      time={result.time}
      timeRanOut={result.reason === "time"}
      timed={quiz.timed}
      isNew={result !== kept?.result}
      isSaved={isSaved}
      onSaved={() => {
        setIsSaved(true);
      }}
      onPractice={(problems) => {
        setMissed(problems);
      }}
      onNew={startAgain}
      onSeeTrick={() => {
        router.dismissTo(trickPath(trick));
      }}
      onNextTrick={(next) => {
        router.dismissTo(trickPath(next));
      }}
      onClose={goBack}
    />
  );
}
