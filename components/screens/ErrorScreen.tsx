import { useEffect } from "react";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { queryClient } from "~/lib/queryClient";
import { reportError } from "~/lib/reportError";
import { ErrorBoundaryProps, router } from "expo-router";
import { Platform, View } from "react-native";

const tryAgain = async (retry: () => Promise<void>) => {
  if (Platform.OS === "web") {
    window.location.reload();
    return;
  }
  queryClient.clear();
  await retry();
};

const startOver = async (retry: () => Promise<void>) => {
  if (Platform.OS === "web") {
    window.location.assign("/");
    return;
  }
  router.replace("/");
  await tryAgain(retry);
};

export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    reportError(error);
    if (Platform.OS === "web") document.getElementById("starting")?.remove();
  }, [error]);

  return (
    <View className="flex-1 items-center justify-center gap-5 bg-page p-8">
      <View className="gap-2">
        <Text role="heading" className="text-center font-bold text-2xl">
          Something went wrong
        </Text>
        <Text className="text-center text-soft">
          It’s our mistake, not yours.
        </Text>
      </View>
      <View className="w-full max-w-[320px] gap-3">
        <Button onPress={() => void tryAgain(retry)}>Try Again</Button>
        <Button look="outline" onPress={() => void startOver(retry)}>
          See All Topics
        </Button>
      </View>
    </View>
  );
}
