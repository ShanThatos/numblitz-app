import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";

/**
 * Keeps the phone's clock readable: dark on coral, or on the page's own color.
 * iOS 27 only allows this because `app.json` sets `UIViewControllerBasedStatusBarAppearance`.
 */
export default function useStatusBar(behind: "coral" | "page") {
  const { colorScheme } = useColorScheme();
  const style = behind === "page" && colorScheme === "dark" ? "light" : "dark";
  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle(style);
    }, [style]),
  );
}
