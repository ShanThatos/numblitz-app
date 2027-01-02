import { useCallback } from "react";
import { useIsDark } from "~/lib/theme";
import { useFocusEffect, useNavigation } from "expo-router";

/**
 * Set on the screen because iOS asks the top screen, not `expo-status-bar`, and
 * only if `app.json` turns on `UIViewControllerBasedStatusBarAppearance`.
 */
export default function useStatusBar(behind: "coral" | "page") {
  const isDark = useIsDark();
  const navigation = useNavigation();
  const style = behind === "page" && isDark ? "light" : "dark";
  useFocusEffect(
    useCallback(() => {
      const isSection = navigation.getState()?.type === "tab";
      const screen = isSection ? navigation.getParent() : navigation;
      screen?.setOptions({ statusBarStyle: style });
    }, [navigation, style]),
  );
}
