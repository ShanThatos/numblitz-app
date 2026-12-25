import { ReactNode } from "react";
import { TrickSummary } from "~/api/tricks";
import { Drawer, Turn } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";

export interface FamilyWithTricks {
  name: string;
  title: string;
  tricks: TrickSummary[];
  done: number;
}

const Ticks = ({ count, done }: { count: number; done: number }) => (
  <View
    aria-hidden
    className={cn("flex-row", count > 16 ? "gap-0.5" : "gap-[3px]")}
  >
    {Array.from({ length: count }, (_, i) => (
      <View
        key={i}
        className={cn(
          "h-2.5 flex-1 rounded-[3px] border",
          i < done ? "border-tick bg-tick" : "border-line bg-pale",
        )}
      />
    ))}
  </View>
);

interface FamilyProps {
  family: FamilyWithTricks;
  selected: boolean;
  onPress: () => void;
  /** The tricks, in a drawer that opens under the title. */
  children?: ReactNode;
  isDrawer?: boolean;
}

/** One kind of trick, and how many of them are done. */
export function Family({
  family,
  selected,
  onPress,
  children,
  isDrawer,
}: FamilyProps) {
  const colors = useColors();
  const { title, tricks, done } = family;
  const count = tricks.length;
  return (
    <View
      className={cn(
        "rounded-[18px] border border-line web:transition-colors web:duration-200",
        selected ? "bg-pale" : "bg-card",
      )}
    >
      <Pressable
        role="button"
        aria-label={`${title}, ${done.toString()} of ${count.toString()} done`}
        aria-expanded={isDrawer ? selected : undefined}
        aria-pressed={isDrawer ? undefined : selected}
        className="gap-[9px] px-3.5 pb-3 pt-[11px] active:opacity-70"
        onPress={onPress}
      >
        <View className="flex-row items-center justify-between gap-2">
          <Text className="shrink text-lg leading-6 font-bold">{title}</Text>
          <View className="flex-row items-center gap-2">
            <Text className="text-[15px] text-soft">
              {done} of {count}
            </Text>
            {isDrawer && (
              <Turn on={selected}>
                <ChevronDown size={20} color={colors.soft} />
              </Turn>
            )}
          </View>
        </View>
        <Ticks count={count} done={done} />
      </Pressable>
      {isDrawer && (
        <Drawer open={selected}>
          <View className="px-2.5 pb-3">{children}</View>
        </Drawer>
      )}
    </View>
  );
}
