import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Milliseconds since the component appeared or `run` changed, up to `length`.
 * Without `plays`, or with Reduce Motion, it is over from the start.
 */
export default function useElapsed(length: number, plays = true, run = 0) {
  const [now, setNow] = useState({ run, elapsed: 0 });
  useEffect(() => {
    if (!plays) return;
    let frame = 0;
    let isGone = false;
    let start: number | undefined;
    const tick = (time: number) => {
      start ??= time;
      const elapsed = Math.min(length, time - start);
      setNow({ run, elapsed });
      if (elapsed < length) frame = requestAnimationFrame(tick);
    };
    void AccessibilityInfo.isReduceMotionEnabled().then((isStill) => {
      if (isGone) return;
      if (isStill) setNow({ run, elapsed: length });
      else frame = requestAnimationFrame(tick);
    });
    return () => {
      isGone = true;
      cancelAnimationFrame(frame);
    };
  }, [length, plays, run]);
  if (!plays) return length;
  return now.run === run ? now.elapsed : 0;
}
