import { cn } from "~/lib/utils";
import { ActivityIndicator, Pressable, PressableProps } from "react-native";
import { Text } from "./Text";

const LOOKS = {
  strong: ["bg-strong", "text-onstrong"],
  coral: ["bg-coral", "text-ink"],
  ink: ["bg-ink", "text-[#fff]"],
  white: ["bg-[#fff]", "text-ink"],
  outline: ["border border-line bg-card", "text-fg"],
} as const;

interface ButtonProps extends Omit<PressableProps, "children"> {
  children: string;
  look?: keyof typeof LOOKS;
  loading?: boolean;
  small?: boolean;
}

export function Button({
  children,
  look = "strong",
  loading,
  small,
  className,
  disabled,
  ...props
}: ButtonProps) {
  const [background, color] = LOOKS[look];
  return (
    <Pressable
      role="button"
      disabled={disabled ?? loading}
      className={cn(
        "flex-row items-center justify-center gap-2 rounded-2xl px-4 active:scale-[0.98] active:opacity-75 web:transition web:duration-150 web:hover:opacity-90",
        small ? "h-11" : "h-14",
        background,
        disabled && "opacity-50",
        className,
      )}
      {...props}
    >
      {loading && <ActivityIndicator size="small" color="#E49D8E" />}
      <Text
        numberOfLines={small ? 1 : 2}
        className={cn(
          "text-center font-semibold web:select-none",
          color,
          !small && "text-[17px] leading-tight",
        )}
      >
        {children}
      </Text>
    </Pressable>
  );
}
