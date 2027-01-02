import { useState } from "react";
import { Platform } from "react-native";

/**
 * On iOS, sending each typed letter back to the box may make it lose the next
 * one. So there the box keeps its own text, and gets a `value` only when the
 * app itself changes it.
 */
export default function useTypedText() {
  const [text, setText] = useState("");
  const [written, setWritten] = useState({ text: "", isNew: false });

  return {
    text,
    write: (next: string) => {
      setText(next);
      setWritten({ text: next, isNew: true });
    },
    boxProps: {
      onChangeText: (typed: string) => {
        setText(typed);
        setWritten((last) => (last.isNew ? { ...last, isNew: false } : last));
      },
      ...(Platform.OS === "ios"
        ? {
            value: written.isNew ? written.text : undefined,
            // Must stay the last text the app wrote: when this changes, it
            // replaces what was typed.
            defaultValue: written.text,
          }
        : { value: text }),
    },
  };
}
