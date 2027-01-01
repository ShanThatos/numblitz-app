import { useRef } from "react";
import { Platform, PressableProps } from "react-native";

/**
 * Acting at the start of a touch can put something new under the finger, such as
 * the results after the last question. The browser's click at the end of the
 * touch would then press that, so it is dropped unless it is on `pressed`.
 */
const ignoreClickOutside = (pressed: Element) => {
  const stop = () => {
    window.removeEventListener("click", onClick, true);
    window.removeEventListener("pointerdown", stop, true);
  };
  const onClick = (event: MouseEvent) => {
    stop();
    const isFromKeyboard = event.detail === 0;
    if (isFromKeyboard || pressed.contains(event.target as Node)) return;
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener("click", onClick, true);
  window.addEventListener("pointerdown", stop, true);
};

/**
 * Props that make a Pressable act the moment it is touched.
 *
 * React Native's own presses are for one finger at a time: while one key is held, a
 * touch on another never becomes a press. Someone typing with two thumbs would lose
 * digits, so this takes the touches themselves, which every key gets.
 *
 * On the web, `onPress` then only serves presses without a pointer, such as the space
 * bar or a screen reader. On iPhones, VoiceOver sends a touch.
 */
export default function useInstantPress(
  action: () => void,
): Pick<PressableProps, "onPress" | "onTouchStart" | "onPointerDown"> {
  const handled = useRef(false);
  if (Platform.OS !== "web") return { onTouchStart: action };
  return {
    onPointerDown: (event) => {
      if (event.nativeEvent.button !== 0) return;
      handled.current = true;
      ignoreClickOutside(event.currentTarget as unknown as Element);
      action();
    },
    onPress: () => {
      if (!handled.current) action();
      handled.current = false;
    },
  };
}
