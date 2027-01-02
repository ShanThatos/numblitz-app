import { useCallback, useEffect, useRef } from "react";
import { PaperState, workedOn } from "~/lib/tournament/paper";

export default function useQuestionTimes(state: PaperState, earlier: number[]) {
  const times = useRef<number[]>([]);
  const before = useRef(state);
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

  return useCallback(
    (isEnd = false) => {
      const { active, answers } = before.current;
      if (isEnd && active !== null && !answers[active]) count(active);
      return times.current.map((time) => Math.round(time));
    },
    [count],
  );
}
