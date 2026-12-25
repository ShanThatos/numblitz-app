import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  finishTest,
  RunningTest,
  saveTest,
  TournamentRefusal,
} from "~/api/tournaments";
import { Typing } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { QuizPlaceholder } from "~/components/screens/quiz/QuizPlaceholder";
import QuizView from "~/components/screens/quiz/QuizView";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import { Href, useRouter } from "expo-router";
import { View } from "react-native";
import { TournamentPage } from "./TournamentPage";

/** The server takes answers for 10 seconds after the end, so this can't wait for a tap. */
const TRY_AGAIN_MS = 2000;
/** After this many tries it is too late anyway, so they get rarer. */
const QUICK_TRIES = 10;
const TRY_LATER_MS = 30_000;

/** Sends the answers one at a time, so that an older set never arrives last. */
const makeSaver = (
  entry: string,
  /** The test has ended, such as on a second device. */
  onOver: (answers: string[]) => void,
) => {
  let isBusy = false;
  let waiting: string[] | null = null;
  return (answers: string[]) => {
    waiting = answers;
    if (isBusy) return;
    isBusy = true;
    void (async () => {
      while (waiting) {
        const next: string[] = waiting;
        waiting = null;
        // The next answer sends all of them again.
        await saveTest(entry, next).catch((error: unknown) => {
          if (error instanceof TournamentRefusal && error.status === 409)
            onOver(next);
          else console.error(error);
        });
      }
      isBusy = false;
    })();
  };
};

/** The browser gets no names, because they would give the tricks away. */
const toQuiz = ({ questions }: RunningTest) => {
  const typing: Record<string, Typing> = {};
  const notes: Record<string, string> = {};
  const problems = questions.map(({ estimate, choices, ...question }, i) => {
    const name = i.toString();
    if (question.rtl) typing[name] = "right-to-left";
    if (estimate) notes[name] = "* Estimate. Within 5% is right.";
    return { ...question, name, answer: "", choices: choices ?? undefined };
  });
  return { problems, typing, notes };
};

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
  start: () => Promise<RunningTest>;
  /** The page that leads here. */
  parent: Href;
}

/** A timed test, for a competition or for practice. */
export function TestScreen({ title, start: request, parent }: TestScreenProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const goBack = useGoBack(parent);
  const { session } = useSession();
  const userId = session?.user.id;

  const [test, setTest] = useState<
    | (ReturnType<typeof toQuiz> & {
        entry: string;
        endsAt: number;
        answers: string[];
        save: (answers: string[]) => void;
      })
    | null
  >(null);
  const [problem, setProblem] = useState<"" | "offline" | "unsent">("");
  const [refusal, setRefusal] = useState("");
  const finalAnswers = useRef<string[]>([]);
  const [failedTries, setFailedTries] = useState(0);
  const [isSending, setIsSending] = useState(false);

  const send = useCallback(
    async (entry: string) => {
      setIsSending(true);
      try {
        await finishTest(entry, finalAnswers.current);
        void queryClient.invalidateQueries({ queryKey: ["tournaments"] });
        void queryClient.invalidateQueries({ queryKey: ["progress"] });
        router.replace(`/tournament/results?entry=${entry}`);
      } catch (error) {
        console.error(error);
        setIsSending(false);
        setFailedTries((tries) => tries + 1);
        setProblem("unsent");
      }
    },
    [queryClient, router],
  );

  const start = useCallback(async () => {
    try {
      const running = await request();
      setProblem("");
      setTest({
        ...toQuiz(running),
        entry: running.entry,
        endsAt: Date.now() + running.milliseconds_left,
        answers: running.answers,
        save: makeSaver(running.entry, (answers) => {
          finalAnswers.current = answers;
          void send(running.entry);
        }),
      });
    } catch (error) {
      if (error instanceof TournamentRefusal) setRefusal(error.message);
      else setProblem("offline");
    }
  }, [request, send]);

  const isStarted = useRef(false);
  useEffect(() => {
    if (!userId || isStarted.current) return;
    isStarted.current = true;
    void start();
  }, [start, userId]);

  const unsent = problem === "unsent" ? test?.entry : undefined;
  useEffect(() => {
    if (!unsent || isSending) return;
    const wait = failedTries <= QUICK_TRIES ? TRY_AGAIN_MS : TRY_LATER_MS;
    const timer = setTimeout(() => void send(unsent), wait);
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
        action="Send again"
        loading={isSending}
        onPress={() => void send(unsent)}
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
          <QuizView
            title={title}
            problems={test.problems}
            typing={test.typing}
            notes={test.notes}
            endsAt={test.endsAt}
            firstAnswers={test.answers}
            onAnswer={test.save}
            onFinish={({ answers }) => {
              finalAnswers.current = answers;
              void send(test.entry);
            }}
            onLeave={goBack}
          />
        )
      )}
    </TournamentPage>
  );
}
