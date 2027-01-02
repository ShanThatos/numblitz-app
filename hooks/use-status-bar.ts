import { useCallback } from "react";
import { useFocusEffect, useNavigation } from "expo-router";
import { useColorScheme } from "nativewind";

/**
 * Set on the screen because iOS asks the top screen, not `expo-status-bar`, and
 * only if `app.json` turns on `UIViewControllerBasedStatusBarAppearance`.
 */
export default function useStatusBar(behind: "coral" | "page") {
  const { colorScheme } = useColorScheme();
  const navigation = useNavigation();
  const style = behind === "page" && colorScheme === "dark" ? "light" : "dark";
  useFocusEffect(
    useCallback(() => {
      const isSection = navigation.getState()?.type === "tab";
      const screen = isSection ? navigation.getParent() : navigation;
      screen?.setOptions({ statusBarStyle: style });
    }, [navigation, style]),
  );
}
