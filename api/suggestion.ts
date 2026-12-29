import { BestScores } from "~/lib/quiz/deviceScores";
import { useIsLocked } from "./lock";
import { MemberProgress, tricksToFix, useProgress } from "./progress";
import { isDone } from "./scores";
import { TrickSummary } from "./tricks";

export interface Suggestion {
  trick: TrickSummary;
  why: string;
}

/** What a member missed lately, or else the quiz that was closest to done. */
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

/** One of these to go on with. Nobody has one before their first quiz or test. */
export const useSuggestion = (tricks: TrickSummary[], best?: BestScores) => {
  const { data: progress } = useProgress();
  const isLocked = useIsLocked(tricks);
  const open = tricks.filter((trick) => !isLocked(trick));
  return findSuggestion(open, best, progress?.member ? progress : undefined);
};
