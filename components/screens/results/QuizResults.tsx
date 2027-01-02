import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNextTrick } from "~/api/nextTrick";
import { useScoreUser } from "~/api/parent";
import { DONE_SCORE } from "~/api/scores";
import { TrickSummary } from "~/api/tricks";
import { MathProblem } from "~/api/types";
import { Button } from "~/components/ui/Button";
import { Notice } from "~/components/ui/Notice";
import useWideScreen from "~/hooks/use-wide-screen";
import { ACCOUNT } from "~/lib/account";
import { keepDeviceScore } from "~/lib/quiz/deviceScores";
import { gradeQuiz } from "~/lib/quiz/grade";
import { isSkipped } from "~/lib/quiz/input";
import { keepScoreForSignIn, saveScore } from "~/lib/quiz/pendingScore";
import { refreshBestScores } from "~/lib/quiz/refreshBestScores";
import { useRouter } from "expo-router";
import { Platform, View } from "react-native";
import ResultsView from "./ResultsView";

interface QuizResultsProps {
  trick: { id: number; name: string; title: string };
  /** The best score before this quiz. */
  oldBest?: number;
  problems: MathProblem[];
  answers: string[];
  times: number[];
  /** In seconds. */
  time: number;
  timeRanOut: boolean;
  /** On other pages nothing says how long it took. */
  timed: boolean;
  /** Not when somebody comes back to it, such as after signing in. */
  isNew: boolean;
  /** Whether the account has it already. */
  isSaved: boolean;
  onSaved: () => void;
  onPractice: (problems: MathProblem[]) => void;
  onNew: () => void;
  onSeeTrick: () => void;
  onNextTrick: (trick: TrickSummary) => void;
  onClose: () => void;
}

const scoreNote = (score: number, total: number) => {
  if (score >= DONE_SCORE) {
    return score === 100
      ? "You got them all right!"
      : "You finished this topic!";
  }
  const needed = Math.ceil((total * DONE_SCORE) / 100);
  return `Get ${needed.toString()} of ${total.toString()} right to finish this topic.`;
};

export default function QuizResults({
  trick,
  oldBest,
  problems,
  answers,
  times,
  time,
  timeRanOut,
  timed,
  isNew,
  isSaved,
  onSaved,
  onPractice,
  onNew,
  onSeeTrick,
  onNextTrick,
  onClose,
}: QuizResultsProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const wide = useWideScreen();
  const { userId, isWaiting, loading: sessionLoading } = useScoreUser();
  const { marks, right, score } = gradeQuiz(problems, answers);
  const missed = problems.filter((_, i) => marks[i] !== "right");

  const [saveState, setSaveState] = useState<"idle" | "saving" | "failed">(
    "idle",
  );
  // An untouched quiz was most likely left alone, so its 0% is not worth keeping.
  const isWorthSaving = !answers.every(isSkipped);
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
      timed,
    },
  };
  const latestScore = useRef(scoreToSave);
  const latestOnSaved = useRef(onSaved);
  useEffect(() => {
    latestScore.current = scoreToSave;
    latestOnSaved.current = onSaved;
  });

  const save = useCallback(async () => {
    if (!userId) return;
    setSaveState("saving");
    try {
      await saveScore(userId, latestScore.current);
      setSaveState("idle");
      latestOnSaved.current();
      void refreshBestScores(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["progress"] });
    } catch (error) {
      console.error(error);
      setSaveState("failed");
    }
  }, [queryClient, userId]);

  const triedToSave = useRef(isSaved);
  useEffect(() => {
    if (!userId || !isWorthSaving || triedToSave.current) return;
    triedToSave.current = true;
    void save();
  }, [isWorthSaving, save, userId]);

  // Without an account, or before a parent agreed, the device remembers the best score.
  const keptOnDevice = useRef(false);
  useEffect(() => {
    if (sessionLoading || userId || !isWorthSaving) return;
    if (triedToSave.current || keptOnDevice.current) return;
    keptOnDevice.current = true;
    void keepDeviceScore(trick.id, score)
      .then(() => refreshBestScores(queryClient))
      .catch((error: unknown) => {
        console.error(error);
      });
  }, [isWorthSaving, queryClient, score, sessionLoading, trick.id, userId]);

  const nextTrick = useNextTrick(trick.id);
  const isPassed = score >= DONE_SCORE;

  const signIn = () => {
    void (async () => {
      if (Platform.OS === "web") await keepScoreForSignIn(scoreToSave);
      router.push(isWaiting ? "/parent/ask" : ACCOUNT);
    })();
  };

  const comparison =
    oldBest === undefined
      ? ""
      : score > oldBest
        ? ` Your old best was ${oldBest.toFixed(0)}%.`
        : ` Your best is ${oldBest.toFixed(0)}%.`;

  const notice =
    saveState === "failed" ? (
      <Notice
        role="alert"
        text="This score wasn’t saved. Check your internet connection."
        action="Try Again"
        onPress={() => void save()}
      />
    ) : isWorthSaving && !sessionLoading && !userId ? (
      <Notice
        role="alert"
        text={
          isWaiting
            ? "We can keep this score in your account once a parent says yes."
            : "Sign in to keep this score on all your devices."
        }
        action={isWaiting ? "Ask a Parent" : "Sign In"}
        onPress={signIn}
      />
    ) : undefined;

  // After a low score the trick helps more than the same problems again.
  const showTrick = score < 70 || !missed.length;
  return (
    <ResultsView
      isNew={isNew}
      title={trick.title}
      trick={trick.name}
      problems={problems}
      answers={answers}
      times={timed ? times : undefined}
      time={timed ? time : undefined}
      timeRanOut={timeRanOut}
      note={scoreNote(score, problems.length) + comparison}
      notice={
        <>
          {isPassed && nextTrick && (
            <Notice
              text={`Next: ${nextTrick.title}`}
              action="Open"
              onPress={() => {
                onNextTrick(nextTrick);
              }}
            />
          )}
          {notice}
        </>
      }
      onClose={onClose}
      footer={
        <View className="flex-row gap-2.5">
          <Button
            look={wide ? "tile" : "outline"}
            className="flex-[1.25] px-2"
            onPress={
              showTrick
                ? onSeeTrick
                : () => {
                    onPractice(missed);
                  }
            }
          >
            {showTrick
              ? missed.length
                ? "See the Steps Again"
                : "Back to the Steps"
              : missed.length === 1
                ? "Practice This One"
                : `Practice These ${missed.length.toString()}`}
          </Button>
          <Button
            look={wide ? "deep" : "strong"}
            className="flex-1 px-2"
            onPress={onNew}
          >
            New Quiz
          </Button>
        </View>
      }
    />
  );
}
