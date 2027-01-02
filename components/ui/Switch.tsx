import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

export const Switch = ({
  label,
  isOn,
  disabled,
  onChange,
}: {
  label: string;
  isOn: boolean;
  disabled?: boolean;
  onChange: (isOn: boolean) => void;
}) => (
  <Pressable
    role="switch"
    aria-label={label}
    aria-checked={isOn}
    disabled={disabled}
    hitSlop={8}
    className={cn(
      "group h-8 w-[52px] items-start justify-center rounded-full border border-soft px-[3px] active:opacity-70 aria-checked:items-end aria-checked:border-strong aria-checked:bg-strong",
      disabled && "opacity-50",
    )}
    onPress={() => {
      onChange(!isOn);
    }}
  >
    <View className="size-6 rounded-full bg-soft group-aria-checked:bg-onstrong" />
  </Pressable>
);
