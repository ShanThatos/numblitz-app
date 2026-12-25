import { ReactNode } from "react";
import useInstantPress from "~/hooks/use-instant-press";
import { BoxCount } from "~/lib/quiz/input";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

const INK = "#121014";

const Square = ({ size, color }: { size: number; color: string }) => (
  <View
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.22,
      borderWidth: 2,
      borderColor: color,
    }}
  />
);

const Fraction = ({ color }: { color: string }) => (
  <View className="items-center" style={{ gap: 2.5 }}>
    <Square size={11} color={color} />
    <View style={{ width: 17, height: 2, backgroundColor: color }} />
    <Square size={11} color={color} />
  </View>
);

const Form = ({
  label,
  selected,
  onPress,
  children,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  children: (color: string) => ReactNode;
}) => (
  <Pressable
    role="radio"
    aria-label={label}
    aria-checked={selected}
    className={cn(
      "h-11 w-16 flex-row items-center justify-center gap-1 rounded-[13px] active:opacity-60 web:touch-manipulation web:select-none",
      selected && "bg-ink",
    )}
    {...useInstantPress(onPress)}
  >
    {children(selected ? "#fff" : INK)}
  </Pressable>
);

/** For a question that doesn't say how to write its answer. */
export function FormPicker({
  count,
  onPick,
}: {
  count: number;
  onPick: (count: BoxCount) => void;
}) {
  const form = (value: BoxCount, label: string) => ({
    label,
    selected: count === value,
    onPress: () => {
      onPick(value);
    },
  });
  return (
    <View
      role="radiogroup"
      aria-label="How to write the answer"
      className="flex-row gap-1 rounded-[17px] bg-[rgba(255,255,255,0.45)] p-1"
    >
      <Form {...form(1, "Number")}>
        {(color) => <Square size={17} color={color} />}
      </Form>
      <Form {...form(2, "Fraction")}>
        {(color) => <Fraction color={color} />}
      </Form>
      <Form {...form(3, "Mixed number")}>
        {(color) => (
          <>
            <Square size={15} color={color} />
            <Fraction color={color} />
          </>
        )}
      </Form>
    </View>
  );
}
