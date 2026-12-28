/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import "~/global.css";
import "~/lib/interops";
// It has to see which page was loaded, before anyone moves on to another.
import "~/lib/quiz/keptResults";

import { useEffect } from "react";
import { focusManager, QueryClientProvider } from "@tanstack/react-query";
import { useLatePurchases } from "~/api/store";
import { AppUpdates } from "~/components/AppUpdates";
import { SessionProvider } from "~/components/contexts/session";
import { AskForStudent } from "~/components/screens/student/AskForStudent";
import { PageFade } from "~/components/ui/motion";
import usePageHead from "~/hooks/use-page-head";
import useWideScreen from "~/hooks/use-wide-screen";
import { queryClient } from "~/lib/clients";
import { useColors, useSavedColorMode } from "~/lib/theme";
import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import { AppState, Platform } from "react-native";

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from "expo-router";

// Keeps the splash screen until the first page can be drawn.
void SplashScreen.preventAutoHideAsync();

/** On a laptop these have the same bar on top, which stays while the rest changes. */
const FADE_THEMSELVES = ["(tabs)", "tutor/index"];

function Screens() {
  usePageHead();
  useLatePurchases();
  const wide = useWideScreen();
  const colors = useColors();
  const hasColorMode = useSavedColorMode();
  const [hasFonts, fontError] = useFonts({
    Lexend_400Regular: require("~/assets/fonts/lexend/Lexend_400Regular.ttf"),
    Lexend_500Medium: require("~/assets/fonts/lexend/Lexend_500Medium.ttf"),
    Lexend_600SemiBold: require("~/assets/fonts/lexend/Lexend_600SemiBold.ttf"),
    Lexend_700Bold: require("~/assets/fonts/lexend/Lexend_700Bold.ttf"),
  });
  const isReady = hasColorMode && (hasFonts || !!fontError);

  useEffect(() => {
    if (fontError) console.error(fontError);
    if (!isReady) return;
    void SplashScreen.hideAsync();
    // The website's own, from app/+html.tsx.
    if (Platform.OS === "web") document.getElementById("starting")?.remove();
  }, [fontError, isReady]);

  if (!isReady) return null;
  return (
    <AppUpdates>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.page },
        }}
        screenLayout={({ children, route }) => (
          <PageFade when={!wide || !FADE_THEMSELVES.includes(route.name)}>
            {children}
          </PageFade>
        )}
      >
        <Stack.Screen
          name="practice/[category]/[model]/quiz"
          options={{ gestureEnabled: false, animation: "fade" }}
        />
        <Stack.Screen name="tournament/test" options={{ animation: "fade" }} />
        <Stack.Screen name="search" options={{ animation: "fade" }} />
      </Stack>
      <AskForStudent />
    </AppUpdates>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === "web") return;
    const subscription = AppState.addEventListener("change", (status) => {
      focusManager.setFocused(status === "active");
    });
    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <Screens />
      </SessionProvider>
    </QueryClientProvider>
  );
}
