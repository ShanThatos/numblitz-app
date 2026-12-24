import { useWindowDimensions } from "react-native";

/** Room for two columns: a laptop, or a tablet on its side. */
export default function useWideScreen() {
  const { width, height } = useWindowDimensions();
  return width >= 900 && height >= 500;
}
