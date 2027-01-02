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
      "group h-8 w-[52px] justify-center rounded-full border border-soft px-[3px] active:opacity-70 aria-checked:border-strong aria-checked:bg-strong",
      disabled && "opacity-50",
    )}
    onPress={() => {
      onChange(!isOn);
    }}
  >
    <View
      className={cn(
        "size-6 rounded-full transition-transform move",
        isOn ? "translate-x-5 bg-onstrong" : "translate-x-0 bg-soft",
      )}
    />
  </Pressable>
);
