import { useMemo } from "react";
import { isForLevel, useLevel } from "~/lib/level";
import { isDone, useBestScores } from "./scores";
import { LearnTab, TrickSummary, useTrickFamilies, useTricks } from "./tricks";

export interface FamilyWithTricks {
  name: string;
  tab: LearnTab;
  title: string;
  /** What is inside, in a few words. */
  about: string;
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
    return {
      best,
      families:
        tricks &&
        families
          ?.map((family): FamilyWithTricks => {
            const { name, tab, display_name: title } = family;
            const own = tricks.filter(
              (trick) => trick.family === name && isForLevel(trick, level),
            );
            return {
              name,
              tab,
              title,
              about:
                level === "elementary"
                  ? (family.elementary_about ?? family.about)
                  : family.about,
              tricks: own,
              done: own.filter(({ id }) => isDone(best, id)).length,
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
