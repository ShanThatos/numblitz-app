import { ReactNode, useSyncExternalStore } from "react";
import { SectionFade } from "~/components/ui/motion";
import { SmallPrint } from "~/components/ui/SmallPrint";
import useKeyboardOpen from "~/hooks/use-keyboard-open";
import useWideScreen from "~/hooks/use-wide-screen";
import { Tabs } from "expo-router";
import { View } from "react-native";
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { SectionBar } from "./SectionBar";

interface TabNavigation {
  getState: () => { index: number; routes: { key: string }[] };
  addListener: (event: "state", onChange: () => void) => () => void;
}

interface SectionProps {
  navigation: TabNavigation;
  routeKey: string;
  children: ReactNode;
}

function Section({ navigation, routeKey, children }: SectionProps) {
  const isShown = useSyncExternalStore(
    (onChange) => navigation.addListener("state", onChange),
    () => {
      const { index, routes } = navigation.getState();
      return routes[index].key === routeKey;
    },
    () => true,
  );
  return <SectionFade isShown={isShown}>{children}</SectionFade>;
}

export function Sections() {
  const wide = useWideScreen();
  const isKeyboardOpen = useKeyboardOpen();
  const { top, right, bottom, left } = useSafeAreaInsets();
  const inside = { top: wide ? 0 : top, right, bottom: 0, left };
  return (
    <View className="flex-1 bg-page">
      <Tabs
        backBehavior="history"
        tabBar={() => (isKeyboardOpen && !wide ? null : <SectionBar />)}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: "transparent" },
          tabBarPosition: wide ? "top" : "bottom",
        }}
        screenLayout={({ children, navigation, route }) => (
          <SafeAreaInsetsContext.Provider value={inside}>
            <Section
              navigation={navigation as TabNavigation}
              routeKey={route.key}
            >
              {children}
            </Section>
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
