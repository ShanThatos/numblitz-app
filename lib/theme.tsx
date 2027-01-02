import { createContext, PropsWithChildren, useContext, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useIsDrawn from "~/hooks/use-is-drawn";
import { Appearance, Platform, useColorScheme } from "react-native";
import { DARK, LIGHT } from "./colors";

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

const ShownMode = createContext<ColorMode | undefined>(undefined);

export const useIsDark = () => {
  const mode = useContext(ShownMode);
  const device = useColorScheme();
  const isDrawn = useIsDrawn();
  const shown = mode === "light" || mode === "dark" ? mode : device;
  return isDrawn && shown === "dark";
};

/** For what can't take a class name, such as drawings. */
export const useColors = () => (useIsDark() ? DARK : LIGHT);

function ShowMode() {
  const mode = useContext(ShownMode);
  const isDark = useIsDark();
  useEffect(() => {
    if (!mode) return;
    if (Platform.OS === "web") {
      document.documentElement.classList.toggle("dark", isDark);
    } else {
      Appearance.setColorScheme(mode === "system" ? "unspecified" : mode);
    }
  }, [mode, isDark]);
  return null;
}

/** Shows the colors chosen earlier. Used once, at the root. */
export function ColorModeProvider({ children }: PropsWithChildren) {
  const { mode } = useColorMode();
  return (
    <ShownMode value={mode}>
      <ShowMode />
      {children}
    </ShownMode>
  );
}
