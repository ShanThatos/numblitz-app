import { useWindowDimensions } from "react-native";
import useWideScreen from "./use-wide-screen";

/**
 * Room for two columns inside the right half of a trick's page. In narrower
 * ones, formulas and digits that stay on one line would be cut off.
 */
export default function useRoomyCards() {
  const { width } = useWindowDimensions();
  return useWideScreen() && width >= 1024;
}
