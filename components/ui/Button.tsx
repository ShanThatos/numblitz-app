import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { ActivityIndicator, Pressable, PressableProps } from "react-native";
import { Text } from "./Text";

const LOOKS = {
  strong: ["bg-strong", "text-onstrong"],
  /** These two stand on coral. */
  deep: ["bg-deep", "text-[#fff]"],
  tile: ["bg-tile", "text-ink"],
  danger: ["bg-alert", "text-page"],
  outline: ["border border-line bg-card", "text-fg"],
} as const;

const SPINNERS = {
  strong: "onstrong",
  deep: "coral",
  tile: "ink",
  danger: "page",
  outline: "coral",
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
  const colors = useColors();
  const [background, color] = LOOKS[look];
  const spinner = SPINNERS[look];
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
      {loading && <ActivityIndicator size="small" color={colors[spinner]} />}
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
