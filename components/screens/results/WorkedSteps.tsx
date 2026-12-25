import { useState } from "react";
import { StepRow } from "~/components/screens/trick/WorkedCard";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { LessonStep } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";

/** The last row of a missed problem's card. It opens to show how to solve it. */
export function WorkedSteps({
  steps,
  problem,
}: {
  steps: LessonStep[];
  problem: string;
}) {
  const colors = useColors();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View className={cn("border-t border-line", isOpen && "pb-2")}>
      <Pressable
        role="button"
        aria-expanded={isOpen}
        className="h-11 flex-row items-center justify-between active:opacity-70"
        onPress={() => {
          setIsOpen(!isOpen);
        }}
      >
        <Text className="text-[15px] font-semibold">
          {isOpen ? "Hide the steps" : "Show the steps"}
        </Text>
        <View className={isOpen ? "rotate-180" : ""}>
          <ChevronDown size={20} color={colors.fg} />
        </View>
      </Pressable>
      {isOpen && (
        <View className="gap-4 pt-1">
          {steps.map((step, i) => (
            <StepRow key={i} number={i + 1} step={step} problem={problem} />
          ))}
        </View>
      )}
    </View>
  );
}
