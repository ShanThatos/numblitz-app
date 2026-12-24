/* eslint-disable @typescript-eslint/unbound-method */
import { useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useColorScheme } from "nativewind";
import palettes from "./theme.json";

/** `theme.json` also gives Tailwind its colors, such as `bg-page`. */
export type Colors = typeof palettes.light;

/** For what cannot take a class name, such as icons and drawings. */
export const useColors = (): Colors =>
  palettes[useColorScheme().colorScheme === "dark" ? "dark" : "light"];

export type ColorMode = "system" | "light" | "dark";

/** `app/+html.tsx` reads this too, before the page is drawn. */
const STORAGE_KEY = "color-mode";
const QUERY_KEY = ["color-mode"];

export const useColorMode = () => {
  const queryClient = useQueryClient();
  const { setColorScheme } = useColorScheme();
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
      setColorScheme(next);
    },
  };
};

/** Shows the colors chosen earlier. Used once, at the root. */
export const useSavedColorMode = () => {
  const { mode } = useColorMode();
  const { setColorScheme } = useColorScheme();
  useEffect(() => {
    if (mode) setColorScheme(mode);
  }, [mode, setColorScheme]);
  return mode !== undefined;
};
