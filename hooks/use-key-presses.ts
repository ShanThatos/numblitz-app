import { useEffect, useRef } from "react";
import { InputEvent } from "~/lib/quiz/input";
import { Platform } from "react-native";

const KEYS: Record<string, InputEvent["type"] | undefined> = {
  Backspace: "backspace",
  Delete: "delete",
  "-": "sign",
  ".": "point",
  c: "clear",
  C: "clear",
  ArrowLeft: "left",
  ArrowRight: "right",
  Home: "front",
  End: "end",
  Tab: "next-box",
  "/": "next-box",
  " ": "turn-around",
};

export default function useKeyPresses(handlers: {
  onInput: (event: InputEvent) => void;
  onEnter: () => void;
  onLetter?: (letter: string) => void;
  onHelp?: () => void;
  onMove?: (step: 1 | -1) => void;
  off?: boolean;
}) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const { onInput, onEnter, onLetter, onHelp, onMove, off } =
        latest.current;
      if (off) return;
      const type = KEYS[event.key];
      if (event.key === "Enter") {
        // Holding Enter down must not submit the questions that follow.
        if (!event.repeat) onEnter();
      } else if (onHelp && /^h$/i.test(event.key)) {
        onHelp();
      } else if (onMove && /^Arrow(Up|Down)$/.test(event.key)) {
        onMove(event.key === "ArrowUp" ? -1 : 1);
      } else if (onLetter) {
        if (!/^[a-g]$/i.test(event.key)) return;
        onLetter(event.key.toUpperCase());
      } else if (/^\d$/.test(event.key)) {
        onInput({ type: "digit", value: event.key });
      } else if (type === "turn-around") {
        if (!event.repeat) onInput({ type });
      } else if (type) onInput({ type } as InputEvent);
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    // Capture, so that this runs before the button that was clicked last. That
    // button keeps the focus, and would treat Enter as another click on it.
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);
}
