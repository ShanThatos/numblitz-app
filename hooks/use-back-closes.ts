import { useEffect, useEffectEvent } from "react";
import { Platform } from "react-native";

export default function useBackCloses(open: boolean, onClose: () => void) {
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (Platform.OS !== "web" || !open) return;
    // The same place once more, so that the router has nothing to do.
    window.history.pushState(window.history.state, "", window.location.href);
    const onBack = () => {
      close();
    };
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
    };
  }, [open]);

  return () => {
    if (Platform.OS === "web") window.history.back();
    else onClose();
  };
}
