import { TrickSummary } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { Icon } from "~/components/ui/Icon";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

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
              "min-h-16 flex-row items-center gap-3 py-2 pr-3 pl-4 active:opacity-70",
              i > 0 && "border-t border-line",
            )}
          >
            <View className="flex-1 gap-0.5">
              <Text className="font-semibold leading-5">{trick.title}</Text>
              <Maths size={15} color={colors.soft}>
                {trick.example}
              </Maths>
            </View>
            <View className="flex-row items-center gap-0.5">
              <Text className="font-semibold text-[15px]">Practice</Text>
              <Icon
                as={ChevronRight}
                size={18}
                strokeWidth={2.4}
                className="text-fg"
              />
            </View>
          </Pressable>
        </Link>
      ))}
    </View>
  );
}
