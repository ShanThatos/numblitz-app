import { cn } from "~/lib/utils";
import { Pressable, PressableProps } from "react-native";
import { Icon } from "./Icon";

import type { LucideIcon } from "lucide-react-native";

interface IconButtonProps extends PressableProps {
  icon: LucideIcon;
  label: string;
  /** Its color. */
  iconClassName?: string;
}

export function IconButton({
  icon,
  label,
  iconClassName = "text-fg",
  className,
  ...props
}: IconButtonProps) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      className={cn(
        "size-11 items-center justify-center rounded-xl active:scale-90 active:opacity-60 web:transition web:duration-150",
        className,
      )}
      {...props}
    >
      <Icon as={icon} size={24} strokeWidth={2.4} className={iconClassName} />
    </Pressable>
  );
}
