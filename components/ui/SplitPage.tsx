import { ReactNode } from "react";
import useStatusBar from "~/hooks/use-status-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface SplitPageProps {
  /** The coral part: on top on a phone, on the left on a laptop. */
  panel: ReactNode;
  children?: ReactNode;
  /** Buttons that always stay in view. */
  footer?: ReactNode;
  onRefresh?: () => void;
}

/** On iOS a button works at the first tap while the keyboard is open, and can be scrolled to. */
const FORMS = {
  keyboardShouldPersistTaps: "handled",
  automaticallyAdjustKeyboardInsets: true,
} as const;

export function SplitPage({
  panel,
  children,
  footer,
  onRefresh,
}: SplitPageProps) {
  useStatusBar("coral");
  const wide = useWideScreen();
  const insets = useSafeAreaInsets();
  const refreshControl = onRefresh && (
    <RefreshControl
      refreshing={false}
      onRefresh={onRefresh}
      tintColor="#121014"
    />
  );

  if (wide) {
    return (
      <View className="flex-1 flex-row bg-page">
        <View className="w-[440px] bg-coral">
          <ScrollView
            className="flex-1"
            contentContainerClassName="min-h-full px-8 pb-8"
            contentContainerStyle={{ paddingTop: insets.top + 20 }}
          >
            {panel}
          </ScrollView>
          {footer && <View className="px-8 pb-8">{footer}</View>}
        </View>
        <ScrollView
          className="flex-1"
          {...FORMS}
          contentContainerClassName="mx-auto w-full max-w-[760px] px-10 pb-12 pt-9"
        >
          {children}
        </ScrollView>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-page">
      {/* Keeps the page from sliding under the phone's clock. */}
      <View className="bg-coral" style={{ height: insets.top }} />
      <ScrollView className="flex-1" refreshControl={refreshControl} {...FORMS}>
        <View className="bg-coral">
          {/* Pulling the page down shows more coral, not a gap. */}
          <View className="absolute bottom-full h-[1000px] w-full bg-coral web:hidden" />
          <View className="mx-auto w-full max-w-[640px] px-4 pb-5 pt-2">
            {panel}
          </View>
        </View>
        <View className="mx-auto w-full max-w-[640px] px-4 pb-6 pt-5">
          {children}
        </View>
      </ScrollView>
      {footer && (
        <View
          className="border-t border-line bg-page"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          <View className="mx-auto w-full max-w-[640px] px-4 pt-3">
            {footer}
          </View>
        </View>
      )}
    </View>
  );
}
