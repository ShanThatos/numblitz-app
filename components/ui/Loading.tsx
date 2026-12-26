import { ReactNode } from "react";
import useGoBack from "~/hooks/use-go-back";
import { useColors } from "~/lib/theme";
import { Href } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { Button } from "./Button";
import { Appear } from "./motion";
import { Text } from "./Text";

/** Fills a page while something loads, or says that it did not load. */
export function Loading({
  failed,
  onRetry,
  parent,
  children,
}: {
  failed?: boolean;
  onRetry?: () => void;
  /** Adds a button that goes back, on pages without the bar of sections. */
  parent?: Href;
  /** A placeholder to show in place of the wheel. */
  children?: ReactNode;
}) {
  const colors = useColors();
  const goBack = useGoBack(parent ?? "/");
  if (!failed) {
    return (
      children ?? (
        <View className="flex-1 items-center justify-center p-10">
          {/* Only for what takes a moment, so that it never flashes. */}
          <Appear from="still" delay={150}>
            <ActivityIndicator size="large" color={colors.tick} />
          </Appear>
        </View>
      )
    );
  }
  return (
    <View
      role="alert"
      className="flex-1 items-center justify-center gap-4 p-10"
    >
      <Text className="text-center text-lg">
        This didn’t load. Check your internet connection and try again.
      </Text>
      <View className="w-full max-w-[240px] gap-3">
        <Button onPress={onRetry}>Try again</Button>
        {parent && (
          <Button look="outline" onPress={goBack}>
            Go back
          </Button>
        )}
      </View>
    </View>
  );
}
