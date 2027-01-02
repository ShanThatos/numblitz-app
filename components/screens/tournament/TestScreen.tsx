import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  finishTest,
  RunningTest,
  saveTest,
  TournamentRefusal,
} from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { QuizPlaceholder } from "~/components/screens/quiz/QuizPlaceholder";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import { useBusy } from "~/lib/busy";
import { AnswerChanges } from "~/lib/tournament/paper";
import { Href, useRouter } from "expo-router";
import { View } from "react-native";
import { PaperProblem } from "./PaperQuestion";
import { TestPaper } from "./TestPaper";
import { TournamentPage } from "./TournamentPage";

/** The server takes answers for 10 seconds after the end, so this can't wait for a tap. */
const TRY_AGAIN_MS = 2000;
/** After this many tries it is too late anyway, so they get rarer. */
const QUICK_TRIES = 10;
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

/** Sends one request at a time, so that an older answer never arrives last. */
const makeSaver = (
  saveAnswers: AnswerKeeper["save"],
  entry: string,
  /** Spent on each question so far. */
  firstSeconds: number[],
  /** The test has ended, such as on a second device. */
  onOver: () => void,
) => {
  /** What the server doesn't have yet. */
  let unsaved: AnswerChanges = {};
  let seconds = firstSeconds;
  let isBusy = false;
  let isWaiting = false;
  const save = (changes: AnswerChanges, soFar: number[]) => {
    seconds = soFar;
    unsaved = { ...unsaved, ...changes };
    isWaiting = true;
    if (isBusy) return;
    isBusy = true;
    void (async () => {
      while (isWaiting) {
        isWaiting = false;
        const sent = unsaved;
        try {
          await saveAnswers(entry, sent, seconds);
          unsaved = Object.fromEntries(
            Object.entries(unsaved).filter(
              ([index, answer]) => sent[Number(index)] !== answer,
            ),
          );
        } catch (error) {
          if (error instanceof TournamentRefusal && error.status === 409)
            onOver();
          // The next answer sends these again.
          else console.error(error);
        }
      }
      isBusy = false;
    })();
  };
  return { save, unsaved: () => unsaved, seconds: () => seconds };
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
  title: string;
  /** Starts the test, or goes on with it. It must stay the same function. */
  start: () => Promise<Started>;
  /** Also always the same. A custom quiz has its own. */
  keeper?: AnswerKeeper;
  /** The page that leads here. */
  parent: Href;
}

/** A test for a competition or for practice, or a custom quiz. */
export function TestScreen({
  title,
  start: request,
  keeper = TEST,
  parent,
}: TestScreenProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const goBack = useGoBack(parent);
  const { session } = useSession();
  const userId = session?.user.id;

  const [test, setTest] = useState<
    | (Pick<RunningTest, "entry" | "answers" | "seconds"> & {
        points?: RunningTest["points"];
        questions: PaperProblem[];
        endsAt?: number;
        saver: ReturnType<typeof makeSaver>;
      })
    | null
  >(null);
  const [problem, setProblem] = useState<"" | "offline" | "unsent">("");
  const [refusal, setRefusal] = useState("");
  const [failedTries, setFailedTries] = useState(0);
  const [isSending, setIsSending] = useState(false);
  // From the start until the last answers have arrived.
  useBusy(!!userId && !refusal);

  const send = useCallback(
    async (entry: string, changes: AnswerChanges, seconds: number[]) => {
      setIsSending(true);
      try {
        await keeper.finish(entry, changes, seconds);
        void queryClient.invalidateQueries({ queryKey: ["tournaments"] });
        void queryClient.invalidateQueries({ queryKey: ["progress"] });
        void queryClient.invalidateQueries({ queryKey: ["custom-quizzes"] });
        router.replace(keeper.results(entry));
      } catch (error) {
        console.error(error);
        setIsSending(false);
        setFailedTries((tries) => tries + 1);
        setProblem("unsent");
      }
    },
    [keeper, queryClient, router],
  );

  const start = useCallback(async () => {
    try {
      const running = await request();
      setProblem("");
      const {
        entry,
        answers,
        seconds = [],
        points,
        milliseconds_left: left,
      } = running;
      const saver = makeSaver(
        keeper.save,
        entry,
        seconds,
        () => void send(entry, saver.unsaved(), saver.seconds()),
      );
      setTest({
        entry,
        answers,
        seconds,
        points,
        questions: toPaper(running),
        endsAt: left === undefined ? undefined : Date.now() + left,
        saver,
      });
    } catch (error) {
      if (error instanceof TournamentRefusal) setRefusal(error.message);
      else setProblem("offline");
    }
  }, [keeper, request, send]);

  const isStarted = useRef(false);
  useEffect(() => {
    if (!userId || isStarted.current) return;
    isStarted.current = true;
    void start();
  }, [start, userId]);

  const unsent = problem === "unsent" ? test : null;
  useEffect(() => {
    if (!unsent || isSending) return;
    const wait = failedTries <= QUICK_TRIES ? TRY_AGAIN_MS : TRY_LATER_MS;
    const timer = setTimeout(
      () => void send(unsent.entry, unsent.saver.unsaved(), unsent.seconds),
      wait,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [unsent, isSending, failedTries, send]);

  if (refusal)
    return <Message text={`${refusal}.`} action="Back" onPress={goBack} />;
  if (unsent) {
    return (
      <Message
        text="Your last answers were not sent yet. Check your internet connection and stay on this page."
        action="Send Again"
        loading={isSending}
        onPress={() =>
          void send(unsent.entry, unsent.saver.unsaved(), unsent.seconds)
        }
      />
    );
  }
  return (
    <TournamentPage
      ready={!!test}
      failed={problem === "offline"}
      placeholder={<QuizPlaceholder onLeave={goBack} />}
      onRetry={() => {
        setProblem("");
        void start();
      }}
    >
      {isSending ? (
        <View className="flex-1 bg-page">
          <Loading />
        </View>
      ) : (
        test && (
          <TestPaper
            title={title}
            problems={test.questions}
            points={test.points}
            endsAt={test.endsAt}
            firstAnswers={test.answers}
            onAnswer={test.saver.save}
            firstSeconds={test.seconds}
            onFinish={(seconds) => {
              // Kept for another try, if this one fails.
              setTest({ ...test, seconds });
              void send(test.entry, test.saver.unsaved(), seconds);
            }}
            onLeave={goBack}
          />
        )
      )}
    </TournamentPage>
  );
}
