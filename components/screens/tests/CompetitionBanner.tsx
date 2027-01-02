import { Icon } from "~/components/ui/Icon";
import { Text } from "~/components/ui/Text";
import { Link } from "expo-router";
import { ChevronRight, Trophy } from "lucide-react-native";
import { Pressable, View } from "react-native";

export const CompetitionBanner = () => {
  return (
    <Link href="/tournament" asChild>
      <Pressable className="min-h-[68px] flex-row items-center gap-3 rounded-[18px] bg-coral py-3 pr-3 pl-3.5 active:scale-[0.98] active:opacity-75 web:transition web:duration-150 web:hover:opacity-90">
        <View className="size-11 items-center justify-center rounded-full bg-tile">
          <Icon as={Trophy} size={23} className="text-ink" />
        </View>
        <View className="flex-1">
          <Text className="font-bold text-[17px] text-ink">
            Weekly Competitions
          </Text>
          <Text className="text-[15px] text-ink">
            Timed and ranked by grade
          </Text>
        </View>
        <Icon as={ChevronRight} size={22} className="text-ink" />
      </Pressable>
    </Link>
  );
};
