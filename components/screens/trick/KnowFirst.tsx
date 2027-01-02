import { prefetchTrick, Trick } from "~/api/tricks";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { skillPath } from "~/lib/trickPage";
import { Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

export const KnowFirst = ({ topics }: { topics: Trick["builds_on"] }) => {
  const colors = useColors();
  if (!topics?.length) return null;
  return (
    <View className="mb-5 gap-2 rounded-2xl bg-pale px-3.5 py-3">
      <Text className="font-bold">Know This First</Text>
      <View className="flex-row flex-wrap gap-2">
        {topics.map((topic) => {
          const prefetch = () => {
            prefetchTrick(topic.name);
          };
          return (
            <Link key={topic.name} href={skillPath(topic)} asChild>
              <Pressable
                onPressIn={prefetch}
                onHoverIn={prefetch}
                className="min-h-11 shrink flex-row items-center gap-1 rounded-xl bg-card py-1.5 pl-3.5 pr-2.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150 web:hover:opacity-80"
              >
                <Text className="shrink leading-5 font-medium">
                  {topic.title}
                </Text>
                <ChevronRight size={18} color={colors.soft} />
              </Pressable>
            </Link>
          );
        })}
      </View>
    </View>
  );
};
