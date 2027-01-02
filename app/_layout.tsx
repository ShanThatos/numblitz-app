/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import "~/global.css";
// It has to see which page was loaded, before anyone moves on to another.
import "~/lib/quiz/keptResults";

import { useEffect } from "react";
import { focusManager } from "@tanstack/react-query";
import { useLatePurchases } from "~/api/store";
import { AppUpdates } from "~/components/AppUpdates";
import { SessionProvider } from "~/components/contexts/session";
import { AskForStudent } from "~/components/screens/student/AskForStudent";
import { HandOverScores } from "~/components/screens/student/HandOverScores";
import { PageFade } from "~/components/ui/motion";
import { UpdateApp } from "~/components/UpdateApp";
import usePageHead from "~/hooks/use-page-head";
import { QueryProvider } from "~/lib/QueryProvider";
import { ColorModeProvider, useColorMode, useColors } from "~/lib/theme";
import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import { AppState, Platform } from "react-native";

export { ErrorScreen as ErrorBoundary } from "~/components/screens/ErrorScreen";

// Keeps the splash screen until the first page can be drawn.
void SplashScreen.preventAutoHideAsync();

function Screens() {
  usePageHead();
  useLatePurchases();
  const colors = useColors();
  const hasColorMode = useColorMode().mode !== undefined;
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
    if (Platform.OS === "web") {
      document.getElementById("starting")?.remove();
      document.documentElement.classList.add("is-ready");
    }
  }, [fontError, isReady]);

  if (!isReady && Platform.OS !== "web") return null;
  return (
    <AppUpdates>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.page },
        }}
        screenLayout={({ children }) => <PageFade>{children}</PageFade>}
      >
        <Stack.Screen
          name="practice/[category]/[model]/quiz"
          options={{ gestureEnabled: false, animation: "fade" }}
        />
        {/* A swipe over the keys moves the cursor, so it must not leave the test. */}
        {[
          "tournament/test",
          "tournament/practice",
          "tournament/math-practice",
          "custom-quiz/take",
        ].map((name) => (
          <Stack.Screen
            key={name}
            name={name}
            options={{ gestureEnabled: false, animation: "fade" }}
          />
        ))}
        <Stack.Screen name="search" options={{ animation: "fade" }} />
      </Stack>
      <AskForStudent />
      <HandOverScores />
      <UpdateApp />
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
    <QueryProvider>
      <SessionProvider>
        <ColorModeProvider>
          <Screens />
        </ColorModeProvider>
      </SessionProvider>
    </QueryProvider>
  );
}
