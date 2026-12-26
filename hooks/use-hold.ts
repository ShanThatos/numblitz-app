import { useEffect, useRef } from "react";
import { Platform } from "react-native";

const HOLD_TIME = 500;

/** Runs `action` once a key was held down for a while. */
export default function useHold(action?: () => void) {
  const latest = useRef(action);
  useEffect(() => {
    latest.current = action;
  });
  const cancel = useRef<(() => void) | null>(null);
  const stop = () => {
    cancel.current?.();
    cancel.current = null;
  };
  useEffect(
    () => () => {
      cancel.current?.();
    },
    [],
  );
  const start = () => {
    if (!latest.current) return;
    stop();
    const timer = setTimeout(() => {
      stop();
      latest.current?.();
    }, HOLD_TIME);
    // In a browser, React Native can miss the end of a touch while another finger is down.
    const isWeb = Platform.OS === "web";
    if (isWeb) {
      window.addEventListener("pointerup", stop, true);
      window.addEventListener("pointercancel", stop, true);
    }
    cancel.current = () => {
      clearTimeout(timer);
      if (!isWeb) return;
      window.removeEventListener("pointerup", stop, true);
      window.removeEventListener("pointercancel", stop, true);
    };
  };
  return { start, stop };
}
