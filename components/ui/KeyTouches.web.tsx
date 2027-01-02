import { ComponentProps } from "react";
import { View } from "react-native";

import type NativeKeyTouches from "./KeyTouches";

/** Browsers see every finger: `useInstantPress` is enough there. */
export default function KeyTouches({
  children,
}: ComponentProps<typeof NativeKeyTouches>) {
  return children;
}

/** Without it, the browser scrolls the page under a swipe. */
export const KeyArea = (props: ComponentProps<typeof View>) => (
  <View className="touch-none" {...props} />
);
