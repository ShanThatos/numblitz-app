import { useEffect, useState } from "react";
import { useIsTooOld } from "~/api/appVersion";
import { Button } from "~/components/ui/Button";
import { Logo } from "~/components/ui/Logo";
import { Text } from "~/components/ui/Text";
import { useIsAppBusy } from "~/lib/busy";
import { Keyboard, Linking, View } from "react-native";

const APP_STORE = "https://apps.apple.com/app/id6737863219";
/** One page may end a moment before the next one begins, such as a test and its results. */
const SETTLE_MS = 500;

/**
 * Covers an iPhone app that is too old, with no way past it but the App Store (the owner's wish, January 2,
 * 2027). It waits while someone is busy. What is under it stays as it was.
 */
export function UpdateApp() {
  const isTooOld = useIsTooOld();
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

  if (!isTooOld || !isOpen) return null;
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
          Update NumBlitz
        </Text>
        <Text className="text-center text-lg leading-7 text-ink">
          This version is too old to use. Your scores will still be here after
          the update.
        </Text>
        <Button
          look="deep"
          className="mt-2 self-stretch"
          onPress={() => {
            Linking.openURL(APP_STORE).catch(console.error);
          }}
        >
          Open the App Store
        </Button>
      </View>
    </View>
  );
}
