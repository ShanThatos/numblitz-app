import { useEffect } from "react";
import { useNavigation } from "expo-router";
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
  useEffect(() => {
    navigation.setOptions({ statusBarStyle: style });
  }, [navigation, style]);
}
