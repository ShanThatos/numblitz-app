import { Text } from "~/components/ui/Text";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

/** Two things side by side, of which one is picked. */
export const Choice = <T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  /** For screen readers, because the options say it themselves. */
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) => (
  <View
    role="radiogroup"
    aria-label={label}
    className="flex-row rounded-2xl border border-line bg-card p-1"
  >
    {options.map(([key, name]) => (
      <Pressable
        key={key}
        role="radio"
        aria-checked={key === value}
        onPress={() => {
          onChange(key);
        }}
        className={cn(
          "h-11 flex-1 items-center justify-center rounded-xl px-1 active:opacity-70",
          key === value && "bg-strong",
        )}
      >
        <Text
          numberOfLines={1}
          className={cn("font-semibold", key === value && "text-onstrong")}
        >
          {name}
        </Text>
      </Pressable>
    ))}
  </View>
);
