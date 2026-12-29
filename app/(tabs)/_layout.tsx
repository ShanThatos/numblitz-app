import { useMemo } from "react";
import { SectionBar } from "~/components/screens/sections/SectionBar";
import { PageFade } from "~/components/ui/motion";
import { SmallPrint } from "~/components/ui/SmallPrint";
import useKeyboardOpen from "~/hooks/use-keyboard-open";
import useWideScreen from "~/hooks/use-wide-screen";
import { useColors } from "~/lib/theme";
import { Tabs } from "expo-router";
import { View } from "react-native";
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
  const isKeyboardOpen = useKeyboardOpen();
  const { top, right, bottom, left } = useSafeAreaInsets();
  // The bar and the small print already keep clear of the clock and the home indicator.
  const inside = useMemo(
    () => ({
      top: wide ? 0 : top,
      right,
      bottom: 0,
      left,
    }),
    [left, right, top, wide],
  );
  return (
    <View className="flex-1 bg-page">
      <Tabs
        backBehavior="history"
        // It would take the room that is left above the keyboard.
        tabBar={() => (isKeyboardOpen && !wide ? null : <SectionBar />)}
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
        <Tabs.Screen name="tutor" />
        <Tabs.Screen name="profile" />
      </Tabs>
      {wide && (
        <View
          className="border-t border-line"
          style={{ paddingBottom: bottom }}
        >
          <SmallPrint className="py-2" />
        </View>
      )}
    </View>
  );
}
