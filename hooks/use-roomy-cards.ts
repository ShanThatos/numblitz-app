import { useWindowDimensions } from "react-native";
import useWideScreen from "./use-wide-screen";

export default function useRoomyCards() {
  const { width } = useWindowDimensions();
  return useWideScreen() && width >= 1024;
}
