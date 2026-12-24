import { useColors } from "~/lib/theme";
import { ActivityIndicator, View } from "react-native";
import { Button } from "./Button";
import { Text } from "./Text";

/** Fills a page while something loads, or says that it did not load. */
export function Loading({
  failed,
  onRetry,
}: {
  failed?: boolean;
  onRetry?: () => void;
}) {
  const colors = useColors();
  if (!failed) {
    return (
      <View className="flex-1 items-center justify-center p-10">
        <ActivityIndicator size="large" color={colors.tick} />
      </View>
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
