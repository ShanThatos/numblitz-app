import { useCallback, useEffect, useRef, useState } from "react";
import { useGenerateModelProblems } from "~/api/mathgen/generate";
import {
  MemberProgress,
  TrickToFix,
  useProgress,
  useSavePractice,
  withTricks,
} from "~/api/progress";
import { MissedTrick, useMissedTricks } from "~/api/tournaments";
import { Typing, useTricks } from "~/api/tricks";
import { PracticeResults } from "~/components/screens/progress/PracticeResults";
import QuizView, { QuizResult } from "~/components/screens/quiz/QuizView";
import { TournamentPage } from "~/components/screens/tournament/TournamentPage";
import useGoBack from "~/hooks/use-go-back";
import { gradeQuiz } from "~/lib/quiz/grade";
import {
  PracticeProblem,
  shareProblems,
  shuffle,
} from "~/lib/tournament/practice";
import { Redirect } from "expo-router";

interface Practice {
  problems: PracticeProblem[];
  typing: Record<string, Typing | undefined>;
  /** The tricks in it, in the order of the list. */
  tricks: TrickToFix["trick"][];
  startedAt: number;
}

/** 20 new problems from the tricks that a member missed. */
export default function MistakePracticeScreen() {
  const goBack = useGoBack("/profile");
  const progress = useProgress();
  const allTricks = useTricks();
  const generate = useGenerateModelProblems();
  const savePractice = useSavePractice();

  const isMember = !!progress.data?.member;
  const toFix =
    progress.data?.member && allTricks.data
      ? withTricks(progress.data, allTricks.data).toFix
      : null;
  const pages = useMissedTricks(toFix?.map(({ trick }) => trick.name) ?? []);

  const [practice, setPractice] = useState<Practice | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [after, setAfter] = useState<MemberProgress | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    async (toFix: TrickToFix[], pages: MissedTrick[]) => {
      try {
        const shares = shareProblems(toFix.map(({ trick }) => trick.name));
        const typing: Practice["typing"] = {};
        const sets = await Promise.all(
          shares.map(async ([trick, count]) => {
            const { problems } = await generate(trick, count);
            const known = pages.find(({ name }) => name === trick)?.typing;
            for (const { name } of problems)
              typing[name] = known?.[name] ?? known?.["*"];
            return problems.map((problem) => ({ trick, problem }));
          }),
        );
        setResult(null);
        setAfter(null);
        setPractice({
          problems: shuffle(sets.flat()),
          typing,
          tricks: toFix.slice(0, shares.length).map(({ trick }) => trick),
          startedAt: Date.now(),
        });
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
    },
    [generate],
  );

  const isLoaded = useRef(false);
  useEffect(() => {
    // A saved list may be older than the last quiz.
    if (isLoaded.current || progress.isFetching) return;
    if (!toFix?.length || !pages.data) return;
    isLoaded.current = true;
    // Every state change in it happens after the problems arrive.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(toFix, pages.data);
  }, [load, pages.data, progress.isFetching, toFix]);

  const save = async ({ problems, startedAt }: Practice, done: QuizResult) => {
    const { marks } = gradeQuiz(
      problems.map(({ problem }) => problem),
      done.answers,
    );
    try {
      setAfter(
        await savePractice(
          startedAt,
          problems.map(({ trick }, i) => [trick, marks[i] === "right"]),
        ),
      );
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  };

  const tryAgain = () => {
    setFailed(false);
    if (practice && result) {
      void save(practice, result);
      return;
    }
    for (const query of [progress, allTricks, pages])
      if (query.isError) void query.refetch();
    isLoaded.current = false;
  };

  // Nothing to practice, or not a member.
  if (
    !practice &&
    !progress.isFetching &&
    (toFix?.length === 0 || (progress.data && !isMember))
  )
    return <Redirect href="/profile" />;
  return (
    <TournamentPage
      ready={!!practice && (!result || !!after)}
      failed={failed || progress.isError || allTricks.isError || pages.isError}
      onRetry={tryAgain}
    >
      {practice &&
        (result && after ? (
          <PracticeResults
            tricks={practice.tricks}
            problems={practice.problems.map(({ problem }) => problem)}
            answers={result.answers}
            after={after}
            left={toFix?.length ?? 0}
            onClose={goBack}
            onMore={() => {
              setPractice(null);
              // The list is new, so its pages may still have to load.
              isLoaded.current = false;
            }}
          />
        ) : (
          <QuizView
            key={practice.startedAt}
            title="Practice"
            problems={practice.problems.map(({ problem }) => problem)}
            typing={practice.typing}
            onFinish={(result) => {
              setResult(result);
              void save(practice, result);
            }}
            onLeave={goBack}
          />
        ))}
    </TournamentPage>
  );
}
