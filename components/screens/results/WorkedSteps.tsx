import { useState } from "react";
import { StepRow } from "~/components/screens/trick/WorkedCard";
import { Drawer, Turn } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { Solution } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";

/** The ways to solve a problem, step by step. */
export const Solutions = ({
  solutions,
  problem,
}: {
  solutions: Solution[];
  problem: string;
}) => (
  <View className="gap-5">
    {solutions.map(({ name, steps }, at) => (
      <View
        key={at}
        className={cn("gap-4", at > 0 && "border-t border-line pt-4")}
      >
        {name && (
          <Text role="heading" aria-level={3} className="text-[17px] font-bold">
            {name}
          </Text>
        )}
        {steps.map((step, i) => (
          <StepRow key={i} number={i + 1} step={step} problem={problem} />
        ))}
      </View>
    ))}
  </View>
);

/** The last row of a missed problem's card. It opens to show how to solve it. */
export function WorkedSteps({
  solutions,
  problem,
}: {
  solutions: Solution[];
  problem: string;
}) {
  const colors = useColors();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View className="border-t border-line">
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
        <Turn on={isOpen}>
          <ChevronDown size={20} color={colors.fg} />
        </Turn>
      </Pressable>
      <Drawer open={isOpen}>
        <View className="pb-2 pt-1">
          <Solutions solutions={solutions} problem={problem} />
        </View>
      </Drawer>
    </View>
  );
}
