import { useRef } from "react";
import { Platform, PressableProps } from "react-native";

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
      action();
    },
    onPress: () => {
      if (!handled.current) action();
      handled.current = false;
    },
  };
}
