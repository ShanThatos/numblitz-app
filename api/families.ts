import { useMemo } from "react";
import { isForLevel, useLevel } from "~/lib/level";
import { isDone as isTrickDone, useBestScores } from "./scores";
import { TrickSummary, useTrickFamilies, useTricks } from "./tricks";

export interface FamilyWithTricks {
  name: string;
  title: string;
  tricks: TrickSummary[];
  done: number;
}

/** The drawers with the tricks for the chosen level, and how many are done. */
export const useFamilies = () => {
  const { level } = useLevel();
  const { data: tricks, isError: tricksFailed, refetch } = useTricks();
  const {
    data: families,
    isError: familiesFailed,
    refetch: refetchFamilies,
  } = useTrickFamilies();
  const { data: best, refetch: refetchBest } = useBestScores();

  return useMemo(() => {
    const isDone = (trick: TrickSummary) => isTrickDone(best, trick.id);
    return {
      level,
      isDone,
      families:
        tricks &&
        families
          ?.map(({ name, display_name: title }): FamilyWithTricks => {
            const own = tricks.filter(
              (trick) => trick.family === name && isForLevel(trick, level),
            );
            return {
              name,
              title,
              tricks: own,
              done: own.filter(isDone).length,
            };
          })
          .filter((family) => family.tricks.length),
      failed: (tricksFailed && !tricks) || (familiesFailed && !families),
      refresh: () => Promise.all([refetch(), refetchFamilies(), refetchBest()]),
    };
  }, [
    best,
    families,
    familiesFailed,
    level,
    refetch,
    refetchBest,
    refetchFamilies,
    tricks,
    tricksFailed,
  ]);
};
