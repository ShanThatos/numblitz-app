import { isForLevel, useLevel } from "~/lib/level";
import { BestScores } from "~/lib/quiz/deviceScores";
import { useIsLocked } from "./lock";
import { isDone, useBestScores } from "./scores";
import { TrickSummary, useTricks } from "./tricks";

/** The next one in the same drawer that isn't done, starting over at its end. */
export const findNextTrick = (
  tricks: TrickSummary[],
  best: BestScores,
  trickId: number,
) => {
  const family = tricks.find(({ id }) => id === trickId)?.family;
  const drawer = tricks.filter((trick) => trick.family === family);
  const place = drawer.findIndex(({ id }) => id === trickId);
  return [
    ...drawer.slice(place + 1),
    ...drawer.slice(0, Math.max(place, 0)),
  ].find(({ id }) => !isDone(best, id));
};

/** Undefined until the scores are known, and once the whole drawer is done. */
export const useNextTrick = (trickId: number) => {
  const { data: tricks } = useTricks();
  const { data: best } = useBestScores();
  const { level } = useLevel();
  const isLocked = useIsLocked(tricks ?? []);
  return (
    tricks &&
    best &&
    findNextTrick(
      tricks.filter(
        (x) => x.id === trickId || (isForLevel(x, level) && !isLocked(x)),
      ),
      best,
      trickId,
    )
  );
};
