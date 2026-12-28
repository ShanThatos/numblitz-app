import useStatusBar from "~/hooks/use-status-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BandPage, BandPageProps, FORMS } from "./BandPage";
import { PageScroll } from "./PageScroll";

/** Beside each other on a laptop, for a coral part with enough in it. Else use `BandPage`. */
export function SplitPage({
  panel,
  children,
  footer,
  onRefresh,
}: Omit<BandPageProps, "width">) {
  useStatusBar("coral");
  const wide = useWideScreen();
  const insets = useSafeAreaInsets();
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
        <PageScroll
          className="flex-1"
          {...FORMS}
          contentContainerClassName="mx-auto w-full max-w-[760px] px-10 pb-12 pt-9"
        >
          {children}
        </PageScroll>
      </View>
    );
  }

  return <BandPage {...{ panel, children, footer, onRefresh }} />;
}
