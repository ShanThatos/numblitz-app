import { cn } from "~/lib/utils";
import { Text as NativeText, TextProps } from "react-native";

const FAMILIES = {
  400: "Lexend_400Regular",
  500: "Lexend_500Medium",
  600: "Lexend_600SemiBold",
  700: "Lexend_700Bold",
};
export type FontWeight = keyof typeof FAMILIES;

/** For what cannot take a class name such as `font-bold`. */
export const fontFamily = (weight: FontWeight = 400) => FAMILIES[weight];

export function Text({ className, ...props }: TextProps) {
  return (
    <NativeText
      className={cn("text-base text-fg font-normal", className)}
      {...props}
    />
  );
}
