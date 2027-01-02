import { StepRow } from "~/components/screens/trick/WorkedCard";
import { Icon } from "~/components/ui/Icon";
import { Appear, Drawer, Turn } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { Solution } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";

const STEP_MS = 60;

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
          <Text role="heading" aria-level={3} className="font-bold text-[17px]">
            {name}
          </Text>
        )}
        {steps.map((step, i) => (
          <Appear key={i} delay={i * STEP_MS}>
            <StepRow number={i + 1} step={step} problem={problem} />
          </Appear>
        ))}
      </View>
    ))}
  </View>
);

export function WorkedSteps({
  solutions,
  problem,
  isOpen,
  onToggle,
}: {
  solutions: Solution[];
  problem: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <View className="border-t border-line">
      <Pressable
        role="button"
        aria-expanded={isOpen}
        className="h-11 flex-row items-center justify-between active:opacity-70"
        onPress={onToggle}
      >
        <Text className="font-semibold text-[15px]">
          {isOpen ? "Hide the Steps" : "Show the Steps"}
        </Text>
        <Turn on={isOpen}>
          <Icon as={ChevronDown} size={20} className="text-fg" />
        </Turn>
      </Pressable>
      <Drawer open={isOpen}>
        <View className="pt-1 pb-2">
          <Solutions solutions={solutions} problem={problem} />
        </View>
      </Drawer>
    </View>
  );
}
