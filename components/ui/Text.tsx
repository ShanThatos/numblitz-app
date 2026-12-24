import { cn } from "~/lib/utils";
import { cssInterop } from "nativewind";
import { Text as NativeText, StyleSheet, TextProps } from "react-native";

const FAMILIES = {
  400: "Lexend_400Regular",
  500: "Lexend_500Medium",
  600: "Lexend_600SemiBold",
  700: "Lexend_700Bold",
};
export type FontWeight = keyof typeof FAMILIES;

export const fontFamily = (weight: FontWeight = 400) => FAMILIES[weight];

/** iOS needs a font family for each weight, so the weight picks the family. */
const LexendText = ({ style, ...props }: TextProps) => {
  const { fontWeight, ...rest } = StyleSheet.flatten(style);
  const weight = Number(fontWeight ?? 400) as FontWeight;
  return (
    <NativeText
      style={[rest, { fontFamily: FAMILIES[weight] ?? FAMILIES[400] }]}
      {...props}
    />
  );
};
cssInterop(LexendText, { className: "style" });

export function Text({ className, ...props }: TextProps) {
  return (
    <LexendText className={cn("text-base text-fg", className)} {...props} />
  );
}
