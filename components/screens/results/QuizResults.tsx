import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { DONE_SCORE } from "~/api/scores";
import { MathProblem } from "~/api/types";
import { useSession } from "~/components/contexts/session";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { gradeQuiz } from "~/lib/quiz/grade";
import { isSkipped } from "~/lib/quiz/input";
import { keepScoreForSignIn, saveScore } from "~/lib/quiz/pendingScore";
import { useRouter } from "expo-router";
import { Platform, View } from "react-native";
import ResultsView from "./ResultsView";

interface QuizResultsProps {
  trick: { id: number; title: string };
  /** The best score before this quiz. */
  oldBest?: number;
  problems: MathProblem[];
  answers: string[];
  times: number[];
  /** In seconds. */
  time: number;
  timeRanOut: boolean;
  /** Practice has no clock, so its score is not kept. */
  isPractice: boolean;
  onRedo: (problems: MathProblem[]) => void;
  onNew: () => void;
  onSeeTrick: () => void;
}

const scoreNote = (score: number, right: number, total: number) => {
  if (score >= DONE_SCORE) {
    return score === 100
      ? "All of them right."
      : `Past the ${DONE_SCORE.toString()}% mark.`;
  }
  const missing = Math.ceil((total * DONE_SCORE) / 100) - right;
  return `${missing.toString()} more right gets you to the ${DONE_SCORE.toString()}% mark.`;
};

const Notice = ({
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
    className="flex-row items-center gap-3 rounded-2xl bg-pale py-2.5 pl-4 pr-2.5"
  >
    <Text className="flex-1 leading-[22px]">{text}</Text>
    <Button small onPress={onPress}>
      {action}
    </Button>
  </View>
);

export default function QuizResults({
  trick,
  oldBest,
  problems,
  answers,
  times,
  time,
  timeRanOut,
  isPractice,
  onRedo,
  onNew,
  onSeeTrick,
}: QuizResultsProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const wide = useWideScreen();
  const { session, loading: sessionLoading } = useSession();
  const userId = session?.user.id;
  const { marks, right, score } = gradeQuiz(problems, answers);
  const missed = problems.filter((_, i) => marks[i] !== "right");

  const [saveState, setSaveState] = useState<"idle" | "saving" | "failed">(
    "idle",
  );
  // An untouched quiz was most likely left alone, so its 0% is not worth keeping.
  const isWorthSaving = !isPractice && !answers.every(isSkipped);
  const scoreToSave = {
    modelId: trick.id,
    result: {
      score,
      correct: right,
      total: problems.length,
      time,
      problems,
      answers,
      times,
    },
  };
  const latestScore = useRef(scoreToSave);
  useEffect(() => {
    latestScore.current = scoreToSave;
  });

  const save = useCallback(async () => {
    if (!userId) return;
    setSaveState("saving");
    try {
      await saveScore(userId, latestScore.current);
      setSaveState("idle");
      void queryClient.invalidateQueries({ queryKey: ["best-scores"] });
    } catch (error) {
      console.error(error);
      setSaveState("failed");
    }
  }, [queryClient, userId]);

  const triedToSave = useRef(false);
  useEffect(() => {
    if (!userId || !isWorthSaving || triedToSave.current) return;
    triedToSave.current = true;
    void save();
  }, [isWorthSaving, save, userId]);

  const signIn = () => {
    void (async () => {
      if (Platform.OS === "web") await keepScoreForSignIn(scoreToSave);
      router.push("/profile");
    })();
  };

  const comparison =
    oldBest === undefined || isPractice
      ? ""
      : score > oldBest
        ? ` Your old best was ${oldBest.toFixed(0)}%.`
        : ` Your best is ${oldBest.toFixed(0)}%.`;

  const notice =
    saveState === "failed" ? (
      <Notice
        text="This score was not saved. Check your connection."
        action="Try again"
        onPress={() => void save()}
      />
    ) : isWorthSaving && !sessionLoading && !userId ? (
      <Notice
        text="Sign in to keep this score."
        action="Sign in"
        onPress={signIn}
      />
    ) : undefined;

  // After a low score the trick helps more than the same problems again.
  const showTrick = score < 70 || !missed.length;
  return (
    <ResultsView
      title={trick.title}
      problems={problems}
      answers={answers}
      times={times}
      time={time}
      timeRanOut={timeRanOut}
      note={
        isPractice
          ? "Practice scores are not kept."
          : scoreNote(score, right, problems.length) + comparison
      }
      notice={notice}
      onClose={onSeeTrick}
      footer={
        <View className="flex-row gap-2.5">
          <Button
            look={wide ? "ink" : "strong"}
            className="flex-[1.25] px-2"
            onPress={
              showTrick
                ? onSeeTrick
                : () => {
                    onRedo(missed);
                  }
            }
          >
            {showTrick
              ? missed.length
                ? "See the trick again"
                : "Back to the trick"
              : missed.length === 1
                ? "Redo this one"
                : `Redo these ${missed.length.toString()}`}
          </Button>
          <Button
            look={wide ? "white" : "coral"}
            className="flex-1 px-2"
            onPress={onNew}
          >
            {isPractice ? "New practice" : "New quiz"}
          </Button>
        </View>
      }
    />
  );
}
