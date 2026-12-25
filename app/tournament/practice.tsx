import { useCallback, useEffect, useRef, useState } from "react";
import { useGenerateModelProblems } from "~/api/mathgen/generate";
import { MissedTrick, useMissedTricks, useTestReview } from "~/api/tournaments";
import { Typing } from "~/api/tricks";
import { MathProblem } from "~/api/types";
import QuizView, { QuizResult } from "~/components/screens/quiz/QuizView";
import ResultsView from "~/components/screens/results/ResultsView";
import { TournamentPage } from "~/components/screens/tournament/TournamentPage";
import { Button } from "~/components/ui/Button";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import { missedTrickNames, missesOf } from "~/lib/tournament";
import { Redirect, useLocalSearchParams } from "expo-router";

const PROBLEM_COUNT = 20;

const shuffle = <T,>(items: T[]) =>
  items
    .map((item) => ({ item, at: Math.random() }))
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item);

interface Practice {
  problems: MathProblem[];
  typing: Record<string, Typing | undefined>;
  startedAt: number;
}

export default function TournamentPracticeScreen() {
  const { entry } = useLocalSearchParams<{ entry: string }>();
  const goBack = useGoBack(`/tournament/misses?entry=${entry}`);
  const wide = useWideScreen();
  const review = useTestReview(entry);
  const tricks = useMissedTricks(
    review.data?.out ? missedTrickNames(missesOf(review.data)) : [],
  );
  const generate = useGenerateModelProblems();

  const [practice, setPractice] = useState<Practice | null>(null);
  const [result, setResult] = useState<(QuizResult & { time: number }) | null>(
    null,
  );
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    async (missed: MissedTrick[]) => {
      try {
        const chosen = shuffle(missed).slice(0, PROBLEM_COUNT);
        const each = Math.ceil(PROBLEM_COUNT / chosen.length);
        const sets = await Promise.all(
          chosen.map(({ name }) => generate(name, each)),
        );
        const typing: Practice["typing"] = {};
        sets.forEach(({ problems }, i) => {
          const { typing: known } = chosen[i];
          for (const { name } of problems)
            typing[name] = known[name] ?? known["*"];
        });
        const problems = shuffle(sets.flatMap((set) => set.problems));
        setResult(null);
        setPractice({
          problems: problems.slice(0, PROBLEM_COUNT),
          typing,
          startedAt: Date.now(),
        });
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
    },
    [generate],
  );

  const missed = tricks.data;
  const isLoaded = useRef(false);
  useEffect(() => {
    if (!missed?.length || isLoaded.current) return;
    isLoaded.current = true;
    // Every state change in it happens after the problems arrive.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(missed);
  }, [load, missed]);

  const loadAgain = () => {
    setPractice(null);
    setFailed(false);
    if (review.isError) void review.refetch();
    else if (missed) void load(missed);
    else void tricks.refetch();
  };

  if (review.data?.out === false)
    return <Redirect href={`/tournament/results?entry=${entry}`} />;
  return (
    <TournamentPage
      ready={!!practice}
      failed={failed || review.isError || tricks.isError}
      onRetry={loadAgain}
    >
      {practice &&
        (result ? (
          <ResultsView
            title="Practice"
            problems={practice.problems}
            answers={result.answers}
            times={result.times}
            time={result.time}
            note="Practice scores are not kept."
            onClose={goBack}
            footer={
              <Button look={wide ? "ink" : "strong"} onPress={loadAgain}>
                New practice
              </Button>
            }
          />
        ) : (
          <QuizView
            key={practice.startedAt}
            title="Practice"
            problems={practice.problems}
            typing={practice.typing}
            onFinish={(result) => {
              setResult({
                ...result,
                time: (Date.now() - practice.startedAt) / 1000,
              });
            }}
            onLeave={goBack}
          />
        ))}
    </TournamentPage>
  );
}
