import { RefObject } from "react";
import { useScrollToTop } from "expo-router";
import { ScrollViewInstance } from "react-native";

/**
 * Pressing a section again in the app's bar goes back to its top. The iPhone's bar should do that by
 * itself, but doesn't find our lists.
 */
export function ScrollsUp({
  scroll,
}: {
  scroll: RefObject<ScrollViewInstance | null>;
}) {
  useScrollToTop(scroll);
  return null;
}
