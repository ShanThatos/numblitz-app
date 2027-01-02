import { useEffect, useState } from "react";
import { useNeededUpdate } from "~/api/appVersion";
import { Button } from "~/components/ui/Button";
import { Logo } from "~/components/ui/Logo";
import { Text } from "~/components/ui/Text";
import { useIsAppBusy } from "~/lib/busy";
import { Keyboard, Linking, View } from "react-native";

const APP_STORE = "https://apps.apple.com/app/id6737863219";
const WEBSITE = "https://numblitz.app";
/** One page may end a moment before the next one begins, such as a test and its results. */
const SETTLE_MS = 500;

export function UpdateApp() {
  const needed = useNeededUpdate();
  const isTooOld = !!needed;
  const isBusy = useIsAppBusy();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isTooOld || isBusy) return;
    const timer = setTimeout(() => {
      Keyboard.dismiss();
      setIsOpen(true);
    }, SETTLE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isBusy, isTooOld]);

  if (!needed || !isOpen) return null;
  const needsIos = needed.for === "ios";
  return (
    <View
      aria-modal
      className="absolute inset-0 items-center justify-center bg-coral p-8"
    >
      <View className="w-full max-w-[400px] items-center gap-4">
        <Logo size={72} />
        <Text
          role="heading"
          aria-level={1}
          className="pt-2 text-center text-[33px] leading-[38px] tracking-tight text-ink font-bold"
        >
          {needsIos ? "Update Your iPhone or iPad" : "Update NumBlitz"}
        </Text>
        <Text className="text-center text-lg leading-7 text-ink">
          {needsIos
            ? `NumBlitz now needs iOS ${needed.version.replace(/\.0$/, "")} or later. If your device can’t get it, use NumBlitz at numblitz.app. Sign in there to see your scores.`
            : "This version is too old to use. Your scores will still be here after the update."}
        </Text>
        <Button
          look="deep"
          className="mt-2 self-stretch"
          onPress={() => {
            Linking.openURL(needsIos ? WEBSITE : APP_STORE).catch(
              console.error,
            );
          }}
        >
          {needsIos ? "Open the Website" : "Open the App Store"}
        </Button>
      </View>
    </View>
  );
}
