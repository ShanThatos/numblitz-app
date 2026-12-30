import { requireNativeView } from "expo";

import type { ViewProps } from "react-native";

/** A text box inside it also takes pictures. The app must delete the file. */
export const NativePasteBox = requireNativeView<
  ViewProps & {
    onPicture: (event: { nativeEvent: { uri: string | null } }) => void;
  }
>("NumblitzPaste");
