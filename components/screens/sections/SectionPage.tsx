import { ReactNode } from "react";
import { SmallPrint } from "~/components/ui/SmallPrint";
import { Text } from "~/components/ui/Text";
import useStatusBar from "~/hooks/use-status-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { cn } from "~/lib/utils";
import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountButton } from "./AccountButton";

/** A section with its title on top. On a laptop the bar has the account button. */
export function SectionPage({
  title,
  before,
  hasAccountButton = true,
  narrow,
  onRefresh,
  children,
}: {
  title: string;
  /** In front of the title. */
  before?: ReactNode;
  hasAccountButton?: boolean;
  /** One column on a laptop too. */
  narrow?: boolean;
  onRefresh?: () => void;
  children: ReactNode;
}) {
  const wide = useWideScreen();
  // On an iPad the bar on top is coral.
  useStatusBar(wide ? "coral" : "page");
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-page"
      contentContainerClassName="grow"
      // For the feedback popup, which React counts as part of the page. Without it, the first press on
      // Send only closes the keyboard on iPhones.
      keyboardShouldPersistTaps="handled"
      style={{ marginTop: insets.top }}
      refreshControl={
        onRefresh && <RefreshControl refreshing={false} onRefresh={onRefresh} />
      }
    >
      <View
        className={cn(
          "mx-auto w-full",
          wide
            ? cn("gap-5 px-9 pt-7", narrow ? "max-w-[712px]" : "max-w-[1280px]")
            : "max-w-[640px] gap-3 px-4 pt-2",
        )}
        style={{ paddingBottom: insets.bottom + 40 }}
      >
        <View className="min-h-11 flex-row items-center gap-1">
          {before}
          <Text
            role="heading"
            aria-level={1}
            className={cn(
              "flex-1 tracking-tight font-bold",
              wide ? "text-3xl" : "text-[25px] leading-8",
            )}
          >
            {title}
          </Text>
          {!wide && hasAccountButton && <AccountButton className="-mr-2.5" />}
        </View>
        {children}
      </View>
      {!wide && <SmallPrint className="mt-auto px-4 pb-5" />}
    </ScrollView>
  );
}
