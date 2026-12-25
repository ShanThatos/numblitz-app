import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Pressable, PressableProps } from "react-native";

import type { LucideIcon } from "lucide-react-native";

interface IconButtonProps extends PressableProps {
  icon: LucideIcon;
  /** What a screen reader calls it. */
  label: string;
  color?: string;
}

export function IconButton({
  icon: Icon,
  label,
  color,
  className,
  ...props
}: IconButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      role="button"
      aria-label={label}
      className={cn(
        "h-11 w-11 items-center justify-center rounded-xl active:scale-90 active:opacity-60 web:transition web:duration-150",
        className,
      )}
      {...props}
    >
      <Icon size={24} strokeWidth={2.4} color={color ?? colors.fg} />
    </Pressable>
  );
}
