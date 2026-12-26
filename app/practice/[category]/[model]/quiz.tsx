import { useCallback, useEffect, useRef, useState } from "react";
import { useGenerateModelProblems } from "~/api/mathgen/generate";
import { useBestScores } from "~/api/scores";
import { useTrick } from "~/api/tricks";
import { MathProblem } from "~/api/types";
import NotFoundScreen from "~/app/+not-found";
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
import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

const PROBLEM_COUNT = 20;
const QUIZ_MS = 5 * 60 * 1000;

export default function QuizRoute() {
  const { category, model, clock } = useLocalSearchParams<{
    category: string;
    model: string;
    clock?: string;
  }>();
  const isPractice = clock === "off";
  const router = useRouter();
  const goBack = useGoBack(`/practice/${category}/${model}`);

  const { data: trick, isError: trickFailed, refetch } = useTrick(model);
  const { data: best } = useBestScores();
  const oldBest = trick ? best?.[trick.id] : undefined;
  const latestBest = useRef(oldBest);
  useEffect(() => {
    latestBest.current = oldBest;
  });

  // The results that were here, if the page was loaded again.
  const [kept] = useState(takeKeptResults);
  const [quiz, setQuiz] = useState<Quiz | null>(kept?.quiz ?? null);
  const [result, setResult] = useState<(QuizResult & { time: number }) | null>(
    kept?.result ?? null,
  );
  const [isSaved, setIsSaved] = useState(kept?.isSaved ?? false);
  useEffect(() => {
    if (quiz && result) keepResults({ quiz, result, isSaved });
    else forgetResults();
  }, [isSaved, quiz, result]);
  // Not when the page is loaded again: that doesn't run this.
  useEffect(() => forgetResults, []);
  const [failed, setFailed] = useState(false);

  const start = useCallback((problems: MathProblem[], isPractice: boolean) => {
    setResult(null);
    setIsSaved(false);
    setQuiz((previous) => ({
      number: (previous?.number ?? 0) + 1,
      problems,
      isPractice,
      startedAt: Date.now(),
      oldBest: latestBest.current,
    }));
  }, []);

  // Only the newest request may start a quiz, so that a late answer to an older
  // one cannot replace the problems of a quiz that is under way.
  const latestRequest = useRef<symbol | null>(null);
  const generateProblems = useGenerateModelProblems();
  const load = useCallback(async () => {
    const request = Symbol();
    latestRequest.current = request;
    try {
      const { problems } = await generateProblems(model, PROBLEM_COUNT);
      if (latestRequest.current !== request) return;
      if (!problems.length) throw new Error("the server sent no problems");
      start(problems, isPractice);
    } catch (error) {
      console.error(error);
      if (latestRequest.current === request) setFailed(true);
    }
  }, [generateProblems, isPractice, model, start]);

  // The clock starts with the problems, so everything else has to be here first.
  const isReady = !!trick;
  const keptModel = useRef(kept ? model : null);
  useEffect(() => {
    if (keptModel.current === model) return;
    // Every state change in it happens after the problems arrive.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isReady) void load();
    return () => {
      latestRequest.current = null;
    };
  }, [isReady, load, model]);

  const loadAgain = () => {
    setQuiz(null);
    setFailed(false);
    void load();
  };

  if (trick === null) return <NotFoundScreen />;
  if (!trick || !quiz) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          parent="/"
          failed={failed || (trickFailed && !trick)}
          onRetry={() => {
            if (trick) loadAgain();
            else void refetch();
          }}
        >
          <QuizPlaceholder onLeave={goBack} />
        </Loading>
      </View>
    );
  }

  const elapsed = () => {
    const passed = Date.now() - quiz.startedAt;
    return (quiz.isPractice ? passed : Math.min(passed, QUIZ_MS)) / 1000;
  };

  if (!result) {
    return (
      <QuizView
        key={quiz.number}
        title={trick.title}
        problems={quiz.problems}
        typing={trick.typing}
        endsAt={quiz.isPractice ? undefined : quiz.startedAt + QUIZ_MS}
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
      problems={quiz.problems}
      answers={result.answers}
      times={result.times}
      time={result.time}
      timeRanOut={result.reason === "time"}
      isPractice={quiz.isPractice}
      isSaved={isSaved}
      onSaved={() => {
        setIsSaved(true);
      }}
      onRedo={(problems) => {
        start(problems, true);
      }}
      onNew={() => {
        loadAgain();
      }}
      // The page before may be the progress page.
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
