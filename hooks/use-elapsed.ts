import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Milliseconds since the component appeared, up to `length`. Without `plays`,
 * or with Reduce Motion, it is over from the start.
 */
export default function useElapsed(length: number, plays = true) {
  const [elapsed, setElapsed] = useState(plays ? 0 : length);
  useEffect(() => {
    if (!plays) return;
    let frame = 0;
    let isGone = false;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      setElapsed(Math.min(length, now - start));
      if (now - start < length) frame = requestAnimationFrame(tick);
    };
    void AccessibilityInfo.isReduceMotionEnabled().then((isStill) => {
      if (isGone) return;
      if (isStill) setElapsed(length);
      else frame = requestAnimationFrame(tick);
    });
    return () => {
      isGone = true;
      cancelAnimationFrame(frame);
    };
  }, [length, plays]);
  return elapsed;
}
