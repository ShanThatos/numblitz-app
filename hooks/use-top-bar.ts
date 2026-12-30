import { Platform } from "react-native";
import useWideScreen from "./use-wide-screen";

/** Whether the website's bar is on top. It has the search and the account button, and the footer is below. */
export default function useTopBar() {
  return useWideScreen() && Platform.OS === "web";
}
