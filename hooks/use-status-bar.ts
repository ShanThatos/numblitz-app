import { useCallback } from "react";
import { useFocusEffect, useNavigation } from "expo-router";
import { useColorScheme } from "nativewind";

/**
 * Keeps the phone's clock readable: dark on coral, or on the page's own color.
 * It is set on the screen because iOS asks the top screen, not `expo-status-bar`,
 * and only if `app.json` turns on `UIViewControllerBasedStatusBarAppearance`.
 */
export default function useStatusBar(behind: "coral" | "page") {
  const { colorScheme } = useColorScheme();
  const navigation = useNavigation();
  const style = behind === "page" && colorScheme === "dark" ? "light" : "dark";
  useFocusEffect(
    useCallback(() => {
      // The sections share one screen, so whichever is open decides.
      const isSection = navigation.getState()?.type === "tab";
      const screen = isSection ? navigation.getParent() : navigation;
      screen?.setOptions({ statusBarStyle: style });
    }, [navigation, style]),
  );
}
