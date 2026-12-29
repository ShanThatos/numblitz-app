import { useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { colorScheme, useColorScheme } from "nativewind";
import { Platform } from "react-native";
import palettes from "./theme.json";

/**
 * `theme.json` also gives Tailwind its colors, such as `bg-page`. No large area is white in dark
 * mode or black in light mode:
 * - `strong` is the main button of a page, what is selected, and an answer.
 * - On coral, which is the same in both modes, boxes are `tile` or the quieter `key`, and the main
 *   button is `deep` with white text.
 * - `blank` and `pen` are the empty boxes and the written answers on a test's paper.
 */
export type Colors = typeof palettes.light;

/** For what cannot take a class name, such as icons and drawings. */
export const useColors = (): Colors =>
  palettes[useColorScheme().colorScheme === "dark" ? "dark" : "light"];

/** What stands on a `tile`, which is light in both modes. */
export const tileColors: Colors = palettes.light;

export type ColorMode = "system" | "light" | "dark";

/** `app/+html.tsx` reads this too, before the page is drawn. */
const STORAGE_KEY = "color-mode";
const QUERY_KEY = ["color-mode"];

export const useColorMode = () => {
  const queryClient = useQueryClient();
  const { data: mode } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async (): Promise<ColorMode> => {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      return saved === "light" || saved === "dark" ? saved : "system";
    },
    staleTime: Infinity,
  });

  return {
    mode,
    setMode: (next: ColorMode) => {
      void AsyncStorage.setItem(STORAGE_KEY, next);
      queryClient.setQueryData(QUERY_KEY, next);
    },
  };
};

/** Shows the colors chosen earlier. Used once, at the root. */
export const useSavedColorMode = () => {
  const { mode } = useColorMode();
  const { colorScheme: shown } = useColorScheme();
  useEffect(() => {
    if (!mode) return;
    colorScheme.set(mode);
    if (Platform.OS === "web") {
      // NativeWind sets this class for "dark", but not for a device in dark mode.
      document.documentElement.classList.toggle("dark", shown === "dark");
    }
  }, [mode, shown]);
  return mode !== undefined;
};
