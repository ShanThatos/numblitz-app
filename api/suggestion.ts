import { BestScores } from "~/lib/quiz/deviceScores";
import { useIsLocked } from "./lock";
import { MemberProgress, tricksToFix, useProgress } from "./progress";
import { isDone } from "./scores";
import { TrickSummary } from "./tricks";

export interface Suggestion {
  trick: TrickSummary;
  why: string;
}

export const findSuggestion = (
  tricks: TrickSummary[],
  best: BestScores = {},
  progress?: Pick<MemberProgress, "to_fix">,
): Suggestion | undefined => {
  const missed = progress && tricksToFix(progress, tricks).at(0);
  if (missed) return { trick: missed, why: "You missed this lately" };
  const tried = tricks
    .map((trick) => ({ trick, score: best[trick.id] ?? 0 }))
    .filter(({ trick, score }) => score > 0 && !isDone(best, trick.id))
    .sort((a, b) => b.score - a.score)
    .at(0);
  return (
    tried && {
      trick: tried.trick,
      why: `Try again: you got ${tried.score.toFixed(0)}%`,
    }
  );
};

export const useSuggestion = (tricks: TrickSummary[], best?: BestScores) => {
  const { data: progress, isLoading } = useProgress();
  const isLocked = useIsLocked(tricks);
  const open = tricks.filter((trick) => !isLocked(trick));
  return {
    suggestion: findSuggestion(
      open,
      best,
      progress?.member ? progress : undefined,
    ),
    isKnown: !!best && !isLoading,
  };
};
