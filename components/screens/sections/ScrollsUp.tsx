import { RefObject } from "react";
import { useScrollToTop } from "expo-router";
import { ScrollViewInstance } from "react-native";

/** The iPhone's bar should do this by itself, but doesn't find our lists. */
export function ScrollsUp({
  scroll,
}: {
  scroll: RefObject<ScrollViewInstance | null>;
}) {
  useScrollToTop(scroll);
  return null;
}
