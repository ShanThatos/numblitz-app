import { useEffect } from "react";
import { Platform } from "react-native";
import { QuizInputEvent } from "../components/QuizInputEvent";

export default function useKeyboardEvents(
  handleEvent: (event: QuizInputEvent) => void,
) {
  useEffect(() => {
    if (Platform.OS !== "web") {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const handle = (quizEvent: QuizInputEvent | null) => {
        event.preventDefault();
        event.stopPropagation();
        if (quizEvent) handleEvent(quizEvent);
      };

      if (event.key === "Enter") {
        // Holding Enter down must not submit the questions that follow.
        handle(event.repeat ? null : { type: "submit" });
      } else if ("0" <= event.key && event.key <= "9")
        handle({ type: "number", value: event.key });
      else if (event.key === "Backspace") handle({ type: "backspace" });
      else if (event.key === "Delete") handle({ type: "delete" });
      else if (event.key === "-") handle({ type: "sign" });
      else if (event.key === ".") handle({ type: "decimal" });
      else if (event.key === "c") handle({ type: "clear" });
      else if (event.key === "ArrowLeft") handle({ type: "cursor-left" });
      else if (event.key === "ArrowRight") handle({ type: "cursor-right" });
      else if (event.key === "Tab") handle({ type: "next" });
    };
    // Capture, so that this runs before the button that was clicked last. That
    // button keeps the focus, and would treat Enter as another click on it.
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [handleEvent]);
}
