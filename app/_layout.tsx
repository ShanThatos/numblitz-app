/* eslint-disable @typescript-eslint/no-require-imports */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import "~/global.css";
import "~/lib/interops";

import { useEffect } from "react";
import { focusManager, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "~/components/contexts/session";
import useCanonicalLink from "~/hooks/use-canonical-link";
import { queryClient } from "~/lib/clients";
import { useColors, useSavedColorMode } from "~/lib/theme";
import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import Head from "expo-router/head";
import { StatusBar } from "expo-status-bar";
import { AppState, Platform } from "react-native";

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from "expo-router";

// Keeps the splash screen until the first page can be drawn.
void SplashScreen.preventAutoHideAsync();

function Screens() {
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
    if (isReady) void SplashScreen.hideAsync();
  }, [fontError, isReady]);

  if (!isReady) return null;
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.page },
        }}
      >
        <Stack.Screen
          name="practice/[category]/[model]/quiz"
          options={{ gestureEnabled: false }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const canonicalLink = useCanonicalLink();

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
    <>
      {Platform.OS === "web" && (
        <Head>
          <title>NumBlitz | Number Sense Mental Math Tricks</title>
          <link rel="canonical" href={canonicalLink} />
        </Head>
      )}
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <Screens />
        </SessionProvider>
      </QueryClientProvider>
    </>
  );
}
