import {
  ComponentProps,
  ComponentRef,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useBusy } from "~/lib/busy";
import { Platform, TextInput } from "react-native";

type Box = ComponentRef<typeof TextInput>;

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
  ref,
  value,
  defaultValue,
  onContentSizeChange,
  onFocus,
  onChangeText,
  ...props
}: ComponentProps<typeof TextInput>) {
  const box = useRef<Box>(null);
  useImperativeHandle<Box | null, Box | null>(ref, () => box.current);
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

  // React doesn't tell us what was typed on the website before the app was there.
  const takeEarlyText = useEffectEvent(() => {
    if (Platform.OS !== "web") return;
    const text = (box.current as unknown as HTMLInputElement | null)?.value;
    if (!text || text === (value ?? defaultValue ?? "")) return;
    setTyped(text);
    onChangeText?.(text);
  });
  useEffect(() => {
    takeEarlyText();
  }, []);

  return (
    <TextInput
      {...props}
      ref={box}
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
