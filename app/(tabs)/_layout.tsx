import { useMemo } from "react";
import { SectionBar } from "~/components/screens/sections/SectionBar";
import { PageFade } from "~/components/ui/motion";
import useWideScreen from "~/hooks/use-wide-screen";
import { useColors } from "~/lib/theme";
import { Tabs } from "expo-router";
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

/**
 * The sections of NumBlitz, with a bar to move between them. Pages outside this
 * folder, such as a trick, a quiz or a test, cover the bar. The folder's name is
 * not part of any address.
 */
export default function SectionsLayout() {
  const colors = useColors();
  const wide = useWideScreen();
  const { top, right, bottom, left } = useSafeAreaInsets();
  // The bar already keeps clear of the clock or the home indicator.
  const inside = useMemo(
    () => ({
      top: wide ? 0 : top,
      right,
      bottom: wide ? bottom : 0,
      left,
    }),
    [bottom, left, right, top, wide],
  );
  return (
    <Tabs
      backBehavior="history"
      tabBar={() => <SectionBar />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.page },
        tabBarPosition: wide ? "top" : "bottom",
      }}
      screenLayout={({ children }) => (
        <SafeAreaInsetsContext.Provider value={inside}>
          <PageFade>{children}</PageFade>
        </SafeAreaInsetsContext.Provider>
      )}
    >
      {/* The router shows only what is named here. */}
      <Tabs.Screen name="index" />
      <Tabs.Screen name="tests" />
      <Tabs.Screen name="tournament" />
      <Tabs.Screen name="progress" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
