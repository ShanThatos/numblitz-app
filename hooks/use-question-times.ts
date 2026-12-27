import { useCallback, useEffect, useRef } from "react";
import { PaperState, workedOn } from "~/lib/tournament/paper";

/** Counts how long a student spends on each question of a test, in seconds. */
export default function useQuestionTimes(
  state: PaperState,
  /** From before, such as after leaving the page. */
  earlier: number[],
) {
  const times = useRef<number[]>([]);
  const before = useRef(state);
  /** When the time began that isn't counted yet. */
  const since = useRef<number | null>(null);

  const count = useCallback((index: number) => {
    const now = Date.now();
    times.current[index] += (now - (since.current ?? now)) / 1000;
    since.current = now;
  }, []);

  useEffect(() => {
    if (since.current !== null) return;
    since.current = Date.now();
    times.current = before.current.problems.map((_, i) => earlier[i] ?? 0);
  }, [earlier]);

  useEffect(() => {
    const index = workedOn(before.current, state);
    before.current = state;
    if (index !== null) count(index);
  }, [state, count]);

  /** The seconds so far. `isEnd` adds what the student was still working on. */
  return useCallback(
    (isEnd = false) => {
      const { active, answers } = before.current;
      if (isEnd && active !== null && !answers[active]) count(active);
      return times.current.map((time) => Math.round(time));
    },
    [count],
  );
}
