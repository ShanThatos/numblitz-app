import useWindowSize from "~/hooks/use-window-size";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

export default function useQuizSpace() {
  const { width, height } = useWindowSize();
  const insets = useSafeAreaInsets();
  const space = height - insets.top - insets.bottom;
  const sideways = space < 500 && width > height;
  const hasKeyboard =
    Platform.OS === "web" &&
    width >= 900 &&
    space >= 500 &&
    window.matchMedia("(pointer: fine)").matches;
  const keyHeight = sideways
    ? clamp((space - 24) / 4 - 8, 34, 58)
    : clamp((space - 270) / 4 - 8, 44, 60);
  return { width, space, sideways, hasKeyboard, keyHeight };
}
