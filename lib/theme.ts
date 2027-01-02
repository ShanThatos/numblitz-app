import { useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useIsDrawn from "~/hooks/use-is-drawn";
import { colorScheme, useColorScheme } from "nativewind";
import { Platform } from "react-native";
import palettes from "./theme.json";

export type Colors = typeof palettes.light;

export const useColors = (): Colors => {
  const { colorScheme } = useColorScheme();
  return palettes[useIsDrawn() && colorScheme === "dark" ? "dark" : "light"];
};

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
