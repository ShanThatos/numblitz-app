import { ReactNode } from "react";
import { Text } from "~/components/ui/text";
import { cn } from "~/lib/utils";
import * as Haptics from "expo-haptics";
import { Platform, Pressable } from "react-native";
import useInstantPress from "../hooks/use-instant-press";
import { QuizInputEvent } from "./QuizInputEvent";

/** The shorter keys are for screens without much height. */
export type QuizKeySize = "full" | "short" | "shortest";

const KEY_HEIGHTS: Record<QuizKeySize, string> = {
  full: "h-16",
  short: "h-11",
  shortest: "h-9",
};
const TEXT_SIZES: Record<QuizKeySize, string> = {
  full: "text-4xl",
  short: "text-3xl",
  shortest: "text-2xl",
};

export interface QuizKeyboardKeyProps extends QuizInputEvent {
  className?: string;
  children?: ReactNode;
  onPress?: (event: QuizInputEvent) => void;
  disabled?: boolean;
  size?: QuizKeySize;
}

export default function QuizKeyboardKey({
  type,
  value,
  className,
  children,
  onPress,
  disabled,
  size = "full",
}: QuizKeyboardKeyProps) {
  const pressProps = useInstantPress(() => {
    if (["ios", "android"].includes(Platform.OS)) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
    }
    onPress?.({ type, value });
  });

  return (
    <Pressable
      className={`box-border flex ${KEY_HEIGHTS[size]} flex-1 items-center justify-center rounded border border-transparent bg-white shadow-sm active:-translate-y-1/3 active:border-neutral-300 active:shadow-none web:select-none ${disabled ? "opacity-30" : ""}`}
      {...(disabled ? {} : pressProps)}
      disabled={disabled}
    >
      {children ?? (
        <Text
          className={cn(
            "font-Katex web:select-none",
            TEXT_SIZES[size],
            className,
          )}
        >
          {value}
        </Text>
      )}
    </Pressable>
  );
}
