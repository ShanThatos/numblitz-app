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
import QuizView from "~/components/screens/quiz/QuizView";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import { Href, useRouter } from "expo-router";
import { View } from "react-native";
import { TournamentPage } from "./TournamentPage";

/** Sends the answers one at a time, so that an older set never arrives last. */
const makeSaver = (entry: string) => {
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
        await saveTest(entry, next).catch(console.error);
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
    if (estimate) notes[name] = "Estimate. Within 5% is right.";
    return { ...question, name, answer: "", choices: choices ?? undefined };
  });
  return { problems, typing, notes };
};

const Message = ({
  text,
  action,
  onPress,
}: {
  text: string;
  action: string;
  onPress: () => void;
}) => (
  <View
    role="alert"
    className="flex-1 items-center justify-center gap-4 bg-page p-10"
  >
    <Text className="max-w-[440px] text-center text-lg">{text}</Text>
    <Button onPress={onPress}>{action}</Button>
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
  const [isSending, setIsSending] = useState(false);

  const start = useCallback(async () => {
    try {
      const running = await request();
      setProblem("");
      setTest({
        ...toQuiz(running),
        entry: running.entry,
        endsAt: Date.now() + running.milliseconds_left,
        answers: running.answers,
        save: makeSaver(running.entry),
      });
    } catch (error) {
      if (error instanceof TournamentRefusal) setRefusal(error.message);
      else setProblem("offline");
    }
  }, [request]);

  const isStarted = useRef(false);
  useEffect(() => {
    if (!userId || isStarted.current) return;
    isStarted.current = true;
    void start();
  }, [start, userId]);

  const send = async (entry: string) => {
    setProblem("");
    setIsSending(true);
    try {
      await finishTest(entry, finalAnswers.current);
      void queryClient.invalidateQueries({ queryKey: ["tournaments"] });
      void queryClient.invalidateQueries({ queryKey: ["progress"] });
      router.replace(`/tournament/results?entry=${entry}`);
    } catch (error) {
      console.error(error);
      setIsSending(false);
      setProblem("unsent");
    }
  };

  if (refusal)
    return <Message text={`${refusal}.`} action="Back" onPress={goBack} />;
  if (test && problem === "unsent") {
    return (
      <Message
        text="Your last answers were not sent. Check your internet connection and stay on this page."
        action="Send again"
        onPress={() => void send(test.entry)}
      />
    );
  }
  return (
    <TournamentPage
      ready={!!test}
      failed={problem === "offline"}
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
