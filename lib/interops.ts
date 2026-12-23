import { AppleAuthenticationButton } from "expo-apple-authentication";
import { Image } from "expo-image";
import { cssInterop } from "nativewind";
import Animated from "react-native-reanimated";

cssInterop(Image, {
  className: "style",
});

cssInterop(AppleAuthenticationButton, {
  className: "style",
});

cssInterop(Animated.View, {
  className: "style",
});
