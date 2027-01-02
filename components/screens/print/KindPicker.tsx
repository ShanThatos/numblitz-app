import { Icon } from "~/components/ui/Icon";
import { Text } from "~/components/ui/Text";
import { cn } from "~/lib/utils";
import { Check } from "lucide-react-native";
import { Pressable, View } from "react-native";

export type PrintKind = "number_sense" | "math" | "quiz";

const KINDS: { key: PrintKind; title: string; note: string }[] = [
  { key: "number_sense", title: "Number Sense", note: "80 questions" },
  { key: "math", title: "General Math", note: "50 questions" },
  { key: "quiz", title: "Custom Quiz", note: "Up to 5 topics" },
];

export const KindPicker = ({
  value,
  onChange,
}: {
  value: PrintKind;
  onChange: (kind: PrintKind) => void;
}) => {
  return (
    <View
      role="radiogroup"
      aria-label="What to print"
      className="gap-2.5 wide:flex-row wide:gap-3"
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
              "group min-h-[62px] flex-row items-center gap-3 rounded-[18px] border-2 border-line bg-card px-3.5 py-2.5 active:opacity-70 aria-checked:border-strong aria-checked:bg-pale wide:flex-1",
            )}
          >
            <View className="size-6 items-center justify-center rounded-full border-2 border-soft group-aria-checked:border-strong group-aria-checked:bg-strong">
              {isPicked && (
                <Icon
                  as={Check}
                  size={15}
                  strokeWidth={3.5}
                  className="text-onstrong"
                />
              )}
            </View>
            <View className="flex-1">
              <Text className="font-semibold text-[17px]">{title}</Text>
              <Text className="text-[15px] text-soft">{note}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};
