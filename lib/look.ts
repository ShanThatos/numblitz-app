import { Platform, Settings } from "react-native";

/** For pictures only, until the owner picks: `simctl launch … -look b` shows Apple's own switches. */
export const HAS_APPLE_SWITCHES =
  Platform.OS === "ios" && Settings.get("look") === "b";
