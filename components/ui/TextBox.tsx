import { ComponentProps, useEffect, useState } from "react";
import { useBusy } from "~/lib/busy";
import { Platform, TextInput } from "react-native";

/**
 * A box to type in. Use it instead of `TextInput`, which can lose the second
 * letter on iPhones.
 *
 * iOS types the first letter into a box that was always empty in a style of its
 * own. React Native 0.88 then replaces that letter with the same one in our
 * style, and a letter typed at that moment is lost. Once a box has had any text,
 * iOS keeps to our style. So an empty box holds a space until it is on the screen.
 * https://github.com/react/react-native/issues/58904
 */
export function TextBox({
  value,
  defaultValue,
  onContentSizeChange,
  onFocus,
  onChangeText,
  ...props
}: ComponentProps<typeof TextInput>) {
  const [typed, setTyped] = useState("");
  useBusy(!!(value ?? typed).trim());
  const [isSpace, setIsSpace] = useState(
    Platform.OS === "ios" && !(value ?? defaultValue),
  );
  // iOS sends these two events only once the space is really there, unlike
  // `onLayout`. A box that iOS uses again may send neither until it is tapped.
  useEffect(() => {
    if (!isSpace) return;
    const timer = setTimeout(() => {
      setIsSpace(false);
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [isSpace]);

  return (
    <TextInput
      {...props}
      value={isSpace ? undefined : value}
      // On iOS, no text at all would leave the space there.
      defaultValue={
        isSpace ? " " : (defaultValue ?? (value === undefined ? "" : undefined))
      }
      onContentSizeChange={(event) => {
        setIsSpace(false);
        onContentSizeChange?.(event);
      }}
      onChangeText={(text) => {
        setTyped(text);
        onChangeText?.(text);
      }}
      onFocus={(event) => {
        setIsSpace(false);
        onFocus?.(event);
      }}
    />
  );
}
