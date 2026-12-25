import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { ask } from "./tournaments";
import { TrickSummary } from "./tricks";
import { useQueryFocusRefetch } from "./utils";

/** This many right in a row take a trick off the list. The server counts them. */
export const RIGHT_TO_FIX = 3;

export interface MemberProgress {
  member: true;
  /** The student's. */
  name: string;
  /** By the names of the tricks, the ones closest to done first. */
  to_fix: { trick: string; streak: number }[];
  fixed: string[];
  /** Past competitions, oldest first. */
  tests: { entry: string; opens_at: string; score: number }[];
}

type Progress = MemberProgress | { member: false };

const keyFor = (user: string | undefined) => ["progress", user];

export const useProgress = () => {
  const user = useUser()?.id;
  return useQueryFocusRefetch({
    queryKey: keyFor(user),
    queryFn: () => ask<Progress>("/progress"),
    enabled: !!user,
    // `ask` tries again by itself.
    retry: false,
  });
};

/** Can be sent twice without harm, because the server knows a practice by when it started. */
export const useSavePractice = () => {
  const client = useQueryClient();
  const user = useUser()?.id;
  return async (
    startedAt: number,
    marks: [trick: string, right: boolean][],
  ) => {
    const progress = await ask<MemberProgress>("/practice", {
      started_at: new Date(startedAt).toISOString(),
      marks,
    });
    client.setQueryData<Progress>(keyFor(user), progress);
    return progress;
  };
};

export interface TrickToFix {
  trick: TrickSummary;
  streak: number;
}

/** With the pages of the tricks. Questions without a trick, such as estimates, are left out. */
export const withTricks = (
  progress: Pick<MemberProgress, "to_fix" | "fixed">,
  tricks: TrickSummary[],
) => {
  const find = (name: string) => tricks.find((trick) => trick.name === name);
  return {
    toFix: progress.to_fix.flatMap(({ trick: name, streak }): TrickToFix[] => {
      const trick = find(name);
      return trick ? [{ trick, streak }] : [];
    }),
    fixed: progress.fixed.flatMap((name) => find(name) ?? []),
  };
};
