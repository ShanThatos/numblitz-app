import { useWindowDimensions } from "react-native";
import useIsDrawn from "./use-is-drawn";

const PHONE = { width: 390, height: 844, scale: 3, fontScale: 1 };

export default function useWindowSize() {
  const size = useWindowDimensions();
  return useIsDrawn() ? size : PHONE;
}
