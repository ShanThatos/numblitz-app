import { ReactNode, RefObject, useRef } from "react";
import { ScrollsUp } from "~/components/screens/sections/ScrollsUp";
import useStatusBar from "~/hooks/use-status-bar";
import useTopBar from "~/hooks/use-top-bar";
import { cn } from "~/lib/utils";
import { RefreshControl, ScrollViewInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PageScroll } from "./PageScroll";
import { SmallPrint } from "./SmallPrint";

export interface BandPageProps {
  panel: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  onRefresh?: () => void;
  scroll?: RefObject<ScrollViewInstance | null>;
  isSection?: boolean;
  width?: string;
}

/** On iOS a button works at the first tap while the keyboard is open, and can be scrolled to. */
export const FORMS = {
  keyboardShouldPersistTaps: "handled",
  automaticallyAdjustKeyboardInsets: true,
} as const;

export function BandPage({
  panel,
  children,
  footer,
  onRefresh,
  scroll,
  isSection,
  width = "max-w-[640px]",
}: BandPageProps) {
  useStatusBar("coral");
  const hasTopBar = useTopBar();
  const own = useRef<ScrollViewInstance>(null);
  const page = scroll ?? own;
  const insets = useSafeAreaInsets();
  const column = cn("mx-auto w-full px-4", width);
  const refreshControl = onRefresh && (
    <RefreshControl
      refreshing={false}
      onRefresh={onRefresh}
      tintColor="#121014"
    />
  );
  return (
    <View className="flex-1 bg-page">
      {isSection && <ScrollsUp scroll={page} />}
      <PageScroll
        ref={page}
        className="flex-1"
        contentContainerClassName="grow"
        style={{ marginTop: insets.top }}
        contentContainerStyle={isSection && { paddingBottom: insets.bottom }}
        refreshControl={refreshControl}
        {...FORMS}
      >
        <View className="bg-coral">
          <View className="absolute bottom-full h-[1000px] w-full bg-coral web:hidden" />
          <View className={cn(column, "pb-5 pt-2")}>{panel}</View>
        </View>
        <View className={cn(column, "pb-10 pt-5")}>{children}</View>
        {isSection && !hasTopBar && (
          <SmallPrint className="mt-auto px-4 pb-5" />
        )}
      </PageScroll>
      <View
        className="absolute left-0 right-0 top-0 bg-coral"
        style={{ height: insets.top }}
      />
      {footer && (
        <View
          className="border-t border-line bg-page"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          <View className={cn(column, "pt-3")}>{footer}</View>
        </View>
      )}
    </View>
  );
}
