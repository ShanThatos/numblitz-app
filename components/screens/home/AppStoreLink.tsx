import { useSyncExternalStore } from "react";
import { Image } from "expo-image";
import { Platform } from "react-native";

const neverChanges = () => () => undefined;
const isIphoneBrowser = () =>
  Platform.OS === "web" && /iPhone|iPod/.test(navigator.userAgent);

/** Offers the app to people who open the website on an iPhone. */
export function AppStoreLink() {
  // Known only in the browser, not when the page is made in advance.
  const isIphone = useSyncExternalStore(
    neverChanges,
    isIphoneBrowser,
    () => false,
  );

  if (!isIphone) return null;
  return (
    <a
      href="https://apps.apple.com/us/app/numblitz/id6737863219"
      target="_blank"
      rel="noreferrer"
      aria-label="Download NumBlitz on the App Store"
      style={{ alignSelf: "center", marginTop: 16 }}
    >
      <Image
        contentFit="contain"
        // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-unsafe-assignment
        source={require("~/assets/images/socials/appstore.png")}
        style={{ height: 48, aspectRatio: 3 }}
      />
    </a>
  );
}
