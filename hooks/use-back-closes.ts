import { useCallback, useEffect, useRef } from "react";
import { Platform } from "react-native";

/**
 * On the website, "back" closes what covers the whole page, as people expect on
 * a phone, instead of leaving the page behind it. Gives what closes it by a
 * button, which goes back too, so that no extra step stays in the history.
 */
export default function useBackCloses(open: boolean, onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (Platform.OS !== "web" || !open) return;
    // The same place once more, so that the router has nothing to do.
    window.history.pushState(window.history.state, "", window.location.href);
    const onBack = () => {
      close.current();
    };
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
    };
  }, [open]);

  return useCallback(() => {
    if (Platform.OS === "web") window.history.back();
    else close.current();
  }, []);
}
