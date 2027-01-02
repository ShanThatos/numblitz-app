import { useWindowDimensions } from "react-native";

export default function useWideScreen() {
  const { width, height } = useWindowDimensions();
  return width >= 900 && height >= 500;
}
