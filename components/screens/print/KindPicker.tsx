import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Check } from "lucide-react-native";
import { Pressable, View } from "react-native";

export type PrintKind = "number_sense" | "math" | "quiz";

const KINDS: { key: PrintKind; title: string; note: string }[] = [
  { key: "number_sense", title: "Number Sense", note: "80 questions" },
  { key: "math", title: "General Math", note: "50 questions" },
  { key: "quiz", title: "Custom Quiz", note: "Up to 5 topics" },
];

/** What to print: the same three things as on the Tests page. */
export const KindPicker = ({
  value,
  onChange,
}: {
  value: PrintKind;
  onChange: (kind: PrintKind) => void;
}) => {
  const wide = useWideScreen();
  const colors = useColors();
  return (
    <View
      role="radiogroup"
      aria-label="What to print"
      className={wide ? "flex-row gap-3" : "gap-2.5"}
    >
      {KINDS.map(({ key, title, note }) => {
        const isPicked = key === value;
        return (
          <Pressable
            key={key}
            role="radio"
            aria-checked={isPicked}
            onPress={() => {
              onChange(key);
            }}
            className={cn(
              "min-h-[62px] flex-row items-center gap-3 rounded-[18px] border-2 px-3.5 py-2.5 active:opacity-70",
              wide && "flex-1",
              isPicked ? "border-strong bg-pale" : "border-line bg-card",
            )}
          >
            <View
              className={cn(
                "h-6 w-6 items-center justify-center rounded-full border-2",
                isPicked ? "border-strong bg-strong" : "border-soft",
              )}
            >
              {isPicked && (
                <Check size={15} strokeWidth={3.5} color={colors.onstrong} />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-[17px] font-semibold">{title}</Text>
              <Text className="text-[15px] text-soft">{note}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};
