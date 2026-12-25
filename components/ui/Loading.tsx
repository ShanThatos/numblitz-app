import { ReactNode } from "react";
import { useColors } from "~/lib/theme";
import { ActivityIndicator, View } from "react-native";
import { Button } from "./Button";
import { Appear } from "./motion";
import { Text } from "./Text";

/** Fills a page while something loads, or says that it did not load. */
export function Loading({
  failed,
  onRetry,
  children,
}: {
  failed?: boolean;
  onRetry?: () => void;
  /** A placeholder to show in place of the wheel. */
  children?: ReactNode;
}) {
  const colors = useColors();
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
        This did not load. Check your internet connection.
      </Text>
      <Button onPress={onRetry}>Try again</Button>
    </View>
  );
}
