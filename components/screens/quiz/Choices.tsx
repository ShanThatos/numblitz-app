import { ProblemText } from "~/components/math/ProblemText";
import { Text } from "~/components/ui/Text";
import useInstantPress from "~/hooks/use-instant-press";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

export const LETTERS = "ABCDEFG";

const Choice = ({
  letter,
  text,
  selected,
  height,
  onSelect,
}: {
  letter: string;
  text: string;
  selected: boolean;
  height: number;
  onSelect: () => void;
}) => (
  <Pressable
    role="radio"
    aria-checked={selected}
    className={cn(
      "flex-row items-center gap-4 rounded-[18px] border-4 border-[#fff] bg-[#fff] px-2.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150",
      selected && "border-ink",
    )}
    style={{ minHeight: height }}
    {...useInstantPress(onSelect)}
  >
    <View
      className={cn(
        "items-center justify-center rounded-xl bg-[#FBDDD6]",
        selected && "bg-ink",
      )}
      style={{ width: height - 24, height: height - 24 }}
    >
      <Text
        className={cn(
          "text-lg text-ink font-semibold web:select-none",
          selected && "text-[#fff]",
        )}
      >
        {letter}
      </Text>
    </View>
    <View className="shrink py-1">
      <ProblemText size={height > 56 ? 24 : 20} weight={600} color="#121014">
        {text}
      </ProblemText>
    </View>
  </Pressable>
);

export function Choices({
  choices,
  selected,
  height,
  onSelect,
}: {
  choices: string[];
  selected: string | null;
  height: number;
  onSelect: (letter: string) => void;
}) {
  return (
    <View role="radiogroup" className="gap-2">
      {choices.map((text, index) => {
        const letter = LETTERS[index];
        return (
          <Choice
            key={letter}
            letter={letter}
            text={text}
            selected={selected === letter}
            height={height}
            onSelect={() => {
              onSelect(letter);
            }}
          />
        );
      })}
    </View>
  );
}
