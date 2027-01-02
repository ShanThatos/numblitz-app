import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { finishTest, RunningTest, saveTest } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { QuizPlaceholder } from "~/components/screens/quiz/QuizPlaceholder";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { Text } from "~/components/ui/Text";
import useAnswerSaver, { LastAnswers } from "~/hooks/use-answer-saver";
import useGoBack from "~/hooks/use-go-back";
import { useBusy } from "~/lib/busy";
import { Refusal } from "~/lib/requests";
import { Href, useRouter } from "expo-router";
import { View } from "react-native";
import { TestPaper } from "./TestPaper";
import { TournamentPage } from "./TournamentPage";

/** The server takes answers for 10 seconds after the end, so this can't wait for a tap. */
const TRY_AGAIN_MS = 1000;
/** After this many tries it is too late anyway, so they get rarer. */
const QUICK_TRIES = 20;
const TRY_LATER_MS = 30_000;

/** A test has points and a clock, and a custom quiz has neither. */
type Started = Pick<RunningTest, "entry" | "answers" | "questions"> &
  Partial<RunningTest>;

/** What happens to the answers. */
export interface AnswerKeeper {
  save: typeof saveTest;
  finish: typeof finishTest;
  results: (entry: string) => Href;
}
const TEST: AnswerKeeper = {
  save: saveTest,
  finish: finishTest,
  results: (entry) => `/tournament/results?entry=${entry}`,
};

/** The browser gets no names, because they would give the tricks away. */
const toPaper = ({ questions }: Started) =>
  questions.map(({ choices, ...question }) => ({
    ...question,
    name: "",
    answer: "",
    choices: choices ?? undefined,
  }));

const Message = ({
  text,
  action,
  loading,
  onPress,
}: {
  text: string;
  action: string;
  loading?: boolean;
  onPress: () => void;
}) => (
  <View
    role="alert"
    className="flex-1 items-center justify-center gap-4 bg-page p-10"
  >
    <Text className="max-w-[440px] text-center text-lg">{text}</Text>
    <Button loading={loading} onPress={onPress}>
      {action}
    </Button>
  </View>
);

interface TestScreenProps {
  /** Tells this test from others. */
  id: string;
  title: string;
  /** Starts the test, or goes on with it. */
  start: () => Promise<Started>;
  /** A custom quiz has its own. */
  keeper?: AnswerKeeper;
  /** The page that leads here. */
  parent: Href;
}

/** A test for a competition or for practice, or a custom quiz. */
export function TestScreen({
  id,
  title,
  start,
  keeper = TEST,
  parent,
}: TestScreenProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const goBack = useGoBack(parent);
  const userId = useSession().session?.user.id;

  const {
    data: test,
    dataUpdatedAt: startedAt,
    error,
    refetch,
  } = useQuery({
    queryKey: ["running-test", id, userId],

    queryFn: async () => {
      const running = await start();
      return { ...running, questions: toPaper(running) };
    },
    enabled: !!userId,
    staleTime: "static",
    gcTime: 0,
  });
  const refusal = error instanceof Refusal ? error.message : "";
  // From the start until the last answers have arrived.
  useBusy(!!userId && !refusal);

  const [failedTries, setFailedTries] = useState(0);
  const {
    mutate: finish,
    isIdle,
    isPending,
    isError,
    variables: last,
  } = useMutation({
    mutationFn: ({ entry, changes, seconds }: LastAnswers) =>
      keeper.finish(entry, changes, seconds),
    // Tried again below, because these tries must go on while the page is hidden.
    retry: false,
    onSuccess: (_answer, { entry }) => {
      for (const key of ["tournaments", "progress", "custom-quizzes"])
        void queryClient.invalidateQueries({ queryKey: [key] });
      router.replace(keeper.results(entry));
    },
    onError: (error) => {
      console.error(error);
      setFailedTries((tries) => tries + 1);
    },
  });
  const { save, unsaved } = useAnswerSaver(keeper.save, (last) => {
    if (isIdle) finish(last);
  });

  useEffect(() => {
    if (!isError) return;
    const timer = setTimeout(
      () => {
        finish(last);
      },
      failedTries <= QUICK_TRIES ? TRY_AGAIN_MS : TRY_LATER_MS,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [failedTries, finish, isError, last]);

  if (refusal)
    return <Message text={`${refusal}.`} action="Back" onPress={goBack} />;
  // Most of the time the second try works, so the first failure is no news.
  if (last && failedTries > 1) {
    return (
      <Message
        text="Your last answers were not sent yet. Check your internet connection and stay on this page."
        action="Send Again"
        loading={isPending}
        onPress={() => {
          finish(last);
        }}
      />
    );
  }
  return (
    <TournamentPage
      ready={!!test}
      failed={!!error}
      placeholder={<QuizPlaceholder onLeave={goBack} />}
      onRetry={() => void refetch()}
    >
      {!isIdle ? (
        <View className="flex-1 bg-page">
          <Loading />
        </View>
      ) : (
        test && (
          <TestPaper
            title={title}
            problems={test.questions}
            points={test.points}
            endsAt={
              test.milliseconds_left === undefined
                ? undefined
                : startedAt + test.milliseconds_left
            }
            firstAnswers={test.answers}
            onAnswer={(changes, seconds) => {
              save(test.entry, changes, seconds);
            }}
            firstSeconds={test.seconds ?? []}
            onFinish={(seconds) => {
              finish({ entry: test.entry, changes: unsaved(), seconds });
            }}
            onLeave={goBack}
          />
        )
      )}
    </TournamentPage>
  );
}
