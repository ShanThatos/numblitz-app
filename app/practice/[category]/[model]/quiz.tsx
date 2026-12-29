import { useCallback, useEffect, useRef, useState } from "react";
import { useIsLocked } from "~/api/lock";
import { useGenerateModelProblems } from "~/api/mathgen/generate";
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
/** Without a clock the problems are longer, so a quiz has fewer. */
const UNTIMED_QUIZ_COUNT = 10;
const QUIZ_MS = 5 * 60 * 1000;

interface Address {
  category: string;
  model: string;
}

/** Practice has the same address with `clock=off`, from when that was all it changed. */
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
  const isForMembers = !!trick?.for_members;
  const isLocked = useIsLocked([trick]);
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
  /** Practice after the quiz, which starts with what was missed. */
  const [missed, setMissed] = useState<MathProblem[]>();

  const timed = !!trick?.timed;
  const start = useCallback(
    (problems: MathProblem[]) => {
      setResult(null);
      setIsSaved(false);
      setQuiz((previous) => ({
        number: (previous?.number ?? 0) + 1,
        problems,
        timed,
        startedAt: Date.now(),
        oldBest: latestBest.current,
      }));
    },
    [timed],
  );

  // Only the newest request may start a quiz, so that a late answer to an older
  // one cannot replace the problems of a quiz that is under way.
  const latestRequest = useRef<symbol | null>(null);
  const generateProblems = useGenerateModelProblems();
  const load = useCallback(async () => {
    const request = Symbol();
    latestRequest.current = request;
    try {
      const { problems } = await generateProblems(
        model,
        timed ? PROBLEM_COUNT : UNTIMED_QUIZ_COUNT,
        isForMembers,
      );
      if (latestRequest.current !== request) return;
      if (!problems?.length) throw new Error("the server sent no problems");
      start(problems);
    } catch (error) {
      console.error(error);
      if (latestRequest.current === request) setFailed(true);
    }
  }, [generateProblems, isForMembers, model, start, timed]);

  // A clock starts with the problems, so everything else has to be here first.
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
  // Its page says how to get in.
  if (trick && !quiz && isLocked(trick))
    return <Redirect href={trickPath(trick)} />;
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

  if (missed) {
    return (
      <PracticeScreen
        {...{ category, model }}
        first={missed}
        onQuiz={() => {
          setMissed(undefined);
          loadAgain();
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
      problems={quiz.problems}
      answers={result.answers}
      times={result.times}
      time={result.time}
      timeRanOut={result.reason === "time"}
      timed={quiz.timed}
      isSaved={isSaved}
      onSaved={() => {
        setIsSaved(true);
      }}
      onPractice={(problems) => {
        setMissed(problems);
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
