import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

/** On is coral, as everything that is selected. */
export const Switch = ({
  label,
  isOn,
  disabled,
  onChange,
}: {
  /** For screen readers. */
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
      "h-8 w-[52px] justify-center rounded-full border px-[3px] active:opacity-70",
      isOn ? "items-end border-strong bg-strong" : "items-start border-soft",
      disabled && "opacity-50",
    )}
    onPress={() => {
      onChange(!isOn);
    }}
  >
    <View
      className={cn("h-6 w-6 rounded-full", isOn ? "bg-onstrong" : "bg-soft")}
    />
  </Pressable>
);
