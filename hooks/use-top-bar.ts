import { Platform } from "react-native";
import useWideScreen from "./use-wide-screen";

export default function useTopBar() {
  return useWideScreen() && Platform.OS === "web";
}
