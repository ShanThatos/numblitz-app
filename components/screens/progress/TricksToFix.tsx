import { RIGHT_TO_FIX, TrickToFix } from "~/api/progress";
import { trickPath } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { Check } from "lucide-react-native";
import { Pressable, View } from "react-native";

const Dots = ({ streak }: { streak: number }) => (
  <View className="flex-row gap-[5px]">
    {Array.from({ length: RIGHT_TO_FIX }, (_, i) => (
      <View
        key={i}
        className={cn(
          "h-3.5 w-3.5 rounded-full",
          i < streak ? "bg-strong" : "border-2 border-line",
        )}
      />
    ))}
  </View>
);

const Fixed = () => {
  const colors = useColors();
  return (
    <View className="flex-row items-center gap-1.5 rounded-[10px] bg-good py-1.5 pl-2 pr-[11px]">
      <Check size={16} strokeWidth={3} color={colors.fg} />
      <Text className="text-[15px] font-semibold">Fixed</Text>
    </View>
  );
};

/** Each trick with how many were right in a row. Opens the trick's page. */
export function TricksToFix({ tricks }: { tricks: TrickToFix[] }) {
  const colors = useColors();
  return (
    <View className="overflow-hidden rounded-[18px] border border-line bg-card">
      {tricks.map(({ trick, streak }, i) => {
        const isFixed = streak >= RIGHT_TO_FIX;
        return (
          <Link key={trick.name} href={trickPath(trick)} asChild>
            <Pressable
              aria-label={`${trick.title}, ${isFixed ? "fixed" : `${streak.toString()} of ${RIGHT_TO_FIX.toString()} right`}`}
              className={cn(
                "min-h-16 flex-row items-center gap-3 px-4 py-2 active:opacity-70",
                i > 0 && "border-t border-line",
              )}
            >
              <View className="flex-1 gap-0.5">
                <Text className="leading-5 font-semibold">{trick.title}</Text>
                <Maths size={15} color={colors.soft}>
                  {trick.example}
                </Maths>
              </View>
              {isFixed ? <Fixed /> : <Dots streak={streak} />}
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}
