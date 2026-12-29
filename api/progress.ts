import { useUser } from "~/components/contexts/session";
import { ask } from "./tournaments";
import { TrickSummary } from "./tricks";
import { useQueryFocusRefetch } from "./utils";

export interface PracticeTests {
  /** How many a practice test has, and how long it takes. */
  questions: number;
  minutes: number;
  /** Whether one is started and its time isn't up. */
  running: boolean;
  /** The latest practice tests, oldest first. */
  tests: { entry: string; started_at: string; score: number }[];
  /** Tests before those, oldest first. Only this is kept of them, so they can't be opened. */
  older: { taken_at: string; score: number }[];
}

interface PastTest {
  entry: string;
  opens_at: string;
  score: number;
}

export interface MemberProgress {
  member: true;
  /** The student's. */
  name: string;
  /** A few tricks to practice, by their names, the most missed lately first. */
  to_fix: { trick: string }[];
  /** Past competitions, oldest first. */
  tests: PastTest[];
  /** The same in general math. */
  math_tests: PastTest[];
  /** Number sense. */
  practice: PracticeTests;
  /** Null for students below grade 6. */
  math_practice: PracticeTests | null;
}

type Progress =
  | MemberProgress
  | {
      member: false;
      /** A member, but a parent's yes or the name and grade are missing. */
      needs_student?: boolean;
    };

export const useProgress = ({ enabled = true } = {}) => {
  const user = useUser()?.id;
  return useQueryFocusRefetch({
    queryKey: ["progress", user],
    queryFn: () => ask<Progress>("/progress"),
    enabled: enabled && !!user,
    // `ask` tries again by itself.
    retry: false,
  });
};

/** The tricks to practice, with their pages. */
export const tricksToFix = (
  { to_fix: toFix }: Pick<MemberProgress, "to_fix">,
  tricks: TrickSummary[],
) =>
  toFix.flatMap(
    ({ trick: name }) => tricks.find((trick) => trick.name === name) ?? [],
  );
