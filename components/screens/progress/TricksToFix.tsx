import { TrickSummary } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

/** Each trick starts its own practice, without a clock. */
export function TricksToFix({ tricks }: { tricks: TrickSummary[] }) {
  const colors = useColors();
  return (
    <View className="overflow-hidden rounded-[18px] border border-line bg-card">
      {tricks.map((trick, i) => (
        <Link
          key={trick.name}
          href={`${trickPath(trick)}/quiz?clock=off`}
          asChild
        >
          <Pressable
            aria-label={`Practice ${trick.title}`}
            className={cn(
              "min-h-16 flex-row items-center gap-3 py-2 pl-4 pr-3 active:opacity-70",
              i > 0 && "border-t border-line",
            )}
          >
            <View className="flex-1 gap-0.5">
              <Text className="leading-5 font-semibold">{trick.title}</Text>
              <Maths size={15} color={colors.soft}>
                {trick.example}
              </Maths>
            </View>
            <View className="flex-row items-center gap-0.5">
              <Text className="text-[15px] font-semibold">Practice</Text>
              <ChevronRight size={18} strokeWidth={2.4} color={colors.fg} />
            </View>
          </Pressable>
        </Link>
      ))}
    </View>
  );
}
