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
 * On the web, React Native handles one touch at a time and waits 50 ms before
 * `onPressIn`. Someone typing with two thumbs would lose digits, so the browser's
 * own pointer events are used there. `onPress` then only serves presses without a
 * pointer, such as the space bar or a screen reader.
 */
export default function useInstantPress(
  action: () => void,
  nativeEvent: "onPress" | "onPressIn" = "onPressIn",
): Pick<PressableProps, "onPress" | "onPressIn" | "onPointerDown"> {
  const handled = useRef(false);
  if (Platform.OS !== "web") return { [nativeEvent]: action };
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
