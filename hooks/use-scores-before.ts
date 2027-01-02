import { createContext, useEffect, useState } from "react";
import { BestScores } from "~/lib/quiz/deviceScores";
import { useIsFocused } from "expo-router";

const MARK_MS = 1600;

interface ScoresBefore {
  before?: BestScores;
  isShown: boolean;
}

export const ScoresBeforeContext = createContext<ScoresBefore>({
  isShown: true,
});

/** The scores that somebody saw here last, so that new ones can fill in from there. */
export default function useScoresBefore(best?: BestScores): ScoresBefore {
  const isShown = useIsFocused();
  const [before, setBefore] = useState<BestScores>();
  useEffect(() => {
    if (!best || !isShown || best === before) return;
    const timer = setTimeout(
      () => {
        setBefore(best);
      },
      before ? MARK_MS : 0,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [before, best, isShown]);
  return { before, isShown };
}
