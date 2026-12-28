import { ReactNode, Ref } from "react";
import { FamilyWithTricks } from "~/api/families";
import { DoneMark } from "~/components/ui/DoneMark";
import { Drawer, Turn } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View, ViewInstance } from "react-native";

/** How much of something is done. */
export const DoneBar = ({ count, done }: { count: number; done: number }) => (
  <View aria-hidden className="h-1.5 overflow-hidden rounded-full bg-pale">
    <View
      className="h-1.5 rounded-full bg-tick"
      style={{ width: `${((100 * done) / count).toString()}%` as `${number}%` }}
    />
  </View>
);

interface FamilyProps {
  family: FamilyWithTricks;
  selected: boolean;
  onPress: () => void;
  ref?: Ref<ViewInstance>;
  /** The tricks, in a drawer that opens under the title. */
  children?: ReactNode;
  isDrawer?: boolean;
}

/** A subject: what is inside, and how many topics are done. */
export function Family({
  family,
  selected,
  onPress,
  children,
  isDrawer,
  ref,
}: FamilyProps) {
  const colors = useColors();
  const { title, about, tricks, done } = family;
  const count = tricks.length;
  return (
    <View
      ref={ref}
      className={cn(
        "rounded-[18px] border web:transition-colors web:duration-200",
        selected
          ? "border-line bg-pale"
          : isDrawer
            ? "border-line bg-card"
            : "border-transparent web:hover:bg-card",
      )}
    >
      <Pressable
        role="button"
        aria-label={`${title}, ${done.toString()} of ${count.toString()} done`}
        aria-expanded={isDrawer ? selected : undefined}
        aria-pressed={isDrawer ? undefined : selected}
        className={cn(
          "min-h-[52px] justify-center px-3.5 active:opacity-70",
          !(isDrawer && selected) && "py-2",
        )}
        onPress={onPress}
      >
        <View className="flex-row items-center justify-between gap-2">
          <View className="shrink">
            <Text
              className={cn(
                "text-[17px] leading-6",
                isDrawer || selected ? "font-bold" : "font-medium",
              )}
            >
              {title}
            </Text>
            {/* An open drawer shows it itself. */}
            {!(isDrawer && selected) && (
              <Text className="text-sm leading-[18px] text-soft">{about}</Text>
            )}
          </View>
          <View className="flex-row items-center gap-2">
            {done === count ? (
              <DoneMark score={100} size={20} />
            ) : (
              <Text className="text-[15px] text-soft">
                {done ? `${done.toString()} of ${count.toString()}` : count}
              </Text>
            )}
            {isDrawer && (
              <Turn on={selected}>
                <ChevronDown size={20} color={colors.soft} />
              </Turn>
            )}
          </View>
        </View>
      </Pressable>
      {isDrawer && (
        <Drawer open={selected}>
          <View className="px-2.5 pb-3">{children}</View>
        </Drawer>
      )}
    </View>
  );
}
