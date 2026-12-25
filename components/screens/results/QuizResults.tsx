import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNextTrick } from "~/api/nextTrick";
import { useProgress } from "~/api/progress";
import { DONE_SCORE } from "~/api/scores";
import { TrickSummary } from "~/api/tricks";
import { MathProblem } from "~/api/types";
import { useSession } from "~/components/contexts/session";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { keepDeviceScore } from "~/lib/quiz/deviceScores";
import { gradeQuiz } from "~/lib/quiz/grade";
import { isSkipped } from "~/lib/quiz/input";
import {
  keepScoreForSignIn,
  savePractice,
  saveScore,
} from "~/lib/quiz/pendingScore";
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
  /** Practice has no clock, so its score is not kept. */
  isPractice: boolean;
  /** Whether the account has it already. */
  isSaved: boolean;
  onSaved: () => void;
  onRedo: (problems: MathProblem[]) => void;
  onNew: () => void;
  onSeeTrick: () => void;
  onNextTrick: (trick: TrickSummary) => void;
  onClose: () => void;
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
  role,
  text,
  action,
  onPress,
}: {
  role?: "alert";
  text: string;
  action: string;
  onPress: () => void;
}) => (
  <View
    role={role}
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
  isSaved,
  onSaved,
  onRedo,
  onNew,
  onSeeTrick,
  onNextTrick,
  onClose,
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
  const isDone = !answers.every(isSkipped);
  const isWorthSaving = !isPractice && isDone;
  // A finished practice takes the trick off a member's list.
  const { data: progress } = useProgress({ enabled: isPractice && isDone });
  const isMember = isPractice && isDone && !!progress?.member;
  const [wasOnList, setWasOnList] = useState(false);
  const isOnList =
    isMember && progress.to_fix.some((x) => x.trick === trick.name);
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
  const latestOnSaved = useRef(onSaved);
  useEffect(() => {
    latestScore.current = scoreToSave;
    latestOnSaved.current = onSaved;
  });

  const save = useCallback(async () => {
    if (!userId) return;
    setSaveState("saving");
    try {
      if (isPractice) await savePractice(userId, trick.id);
      else await saveScore(userId, latestScore.current);
      setSaveState("idle");
      latestOnSaved.current();
      void refreshBestScores(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["progress"] });
    } catch (error) {
      console.error(error);
      setSaveState("failed");
    }
  }, [isPractice, queryClient, trick.id, userId]);

  const triedToSave = useRef(isSaved);
  useEffect(() => {
    if (!userId || !(isWorthSaving || isMember) || triedToSave.current) return;
    triedToSave.current = true;
    // Saving takes it off the list, so this has to be known before.
    setWasOnList(isOnList);
    void save();
  }, [isMember, isOnList, isWorthSaving, save, userId]);

  // Without an account, the device remembers the best score.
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
  const isPassed = !isPractice && score >= DONE_SCORE;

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
        role="alert"
        text={`This ${isPractice ? "practice" : "score"} was not saved. Check your connection.`}
        action="Try again"
        onPress={() => void save()}
      />
    ) : isWorthSaving && !sessionLoading && !userId ? (
      <Notice
        role="alert"
        text="Sign in to keep this score on all your devices."
        action="Sign in"
        onPress={signIn}
      />
    ) : undefined;

  // After a low score the trick helps more than the same problems again.
  const showTrick = score < 70 || !missed.length;
  return (
    <ResultsView
      title={trick.title}
      trick={trick.name}
      problems={problems}
      answers={answers}
      times={times}
      time={time}
      timeRanOut={timeRanOut}
      note={
        isPractice
          ? wasOnList && saveState === "idle"
            ? "This trick is off your list."
            : "Practice scores are not kept."
          : scoreNote(score, right, problems.length) + comparison
      }
      notice={
        <>
          {isPassed && nextTrick && (
            <Notice
              text={`Next trick: ${nextTrick.title}`}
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
