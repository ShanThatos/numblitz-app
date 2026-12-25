import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/** How much room a quiz has, and what that means for its keys. */
export default function useQuizSpace() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Phone browsers have less height than the app, because of their toolbars.
  const space = height - insets.top - insets.bottom;
  const sideways = space < 500 && width > height;
  const hasKeyboard =
    Platform.OS === "web" &&
    width >= 900 &&
    space >= 500 &&
    window.matchMedia("(pointer: fine)").matches;
  const keyHeight = sideways
    ? clamp((space - 24) / 4 - 8, 34, 58)
    : clamp((space - 270) / 5 - 8, 36, 58);
  return { width, space, sideways, hasKeyboard, keyHeight };
}
