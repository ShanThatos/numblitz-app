import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { Link } from "expo-router";
import { ChevronRight, Trophy } from "lucide-react-native";
import { Pressable, View } from "react-native";

/**
 * Always on top of the Tests page, and unlike its cards. It names no date or
 * price, because the competition page tells who can take part (the owner's wishes).
 */
export const CompetitionBanner = () => {
  const colors = useColors();
  return (
    <Link href="/tournament" asChild>
      <Pressable className="min-h-[68px] flex-row items-center gap-3 rounded-[18px] bg-coral py-3 pl-3.5 pr-3 active:opacity-75 web:transition web:duration-150 web:hover:opacity-90">
        <View className="h-11 w-11 items-center justify-center rounded-full bg-tile">
          <Trophy size={23} color={colors.ink} />
        </View>
        <View className="flex-1">
          <Text className="text-[17px] text-ink font-bold">
            Weekly Competitions
          </Text>
          <Text className="text-[15px] text-ink">
            Timed and ranked by grade
          </Text>
        </View>
        <ChevronRight size={22} color={colors.ink} />
      </Pressable>
    </Link>
  );
};
