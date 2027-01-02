import { useUser } from "~/components/contexts/session";
import { ask } from "./tournaments";
import { TrickSummary } from "./tricks";
import { useQueryFocusRefetch } from "./utils";

export interface PracticeTests {
  questions: number;
  minutes: number;
  running: boolean;
  tests: { entry: string; started_at: string; score: number }[];
  older: { taken_at: string; score: number }[];
}

interface PastTest {
  entry: string;
  opens_at: string;
  score: number;
}

export interface MemberProgress {
  member: true;
  name: string;
  to_fix: { trick: string }[];
  tests: PastTest[];
  math_tests: PastTest[];
  practice: PracticeTests;
  math_practice: PracticeTests | null;
}

type Progress =
  | MemberProgress
  | {
      member: false;
      needs_student?: boolean;
    };

export const useProgress = ({ enabled = true } = {}) => {
  const user = useUser()?.id;
  return useQueryFocusRefetch({
    queryKey: ["progress", user],
    queryFn: () => ask<Progress>("/progress"),
    enabled: enabled && !!user,
    retry: false,
  });
};

export const tricksToFix = (
  { to_fix: toFix }: Pick<MemberProgress, "to_fix">,
  tricks: TrickSummary[],
) =>
  toFix.flatMap(
    ({ trick: name }) => tricks.find((trick) => trick.name === name) ?? [],
  );
