import { prefetchTrick, TopicLink } from "~/api/tricks";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { trickPath } from "~/lib/trickPage";
import { Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

export const KnowFirst = ({ topics }: { topics: TopicLink[] | null }) => {
  const colors = useColors();
  if (!topics?.length) return null;
  return (
    <View className="-mt-2 flex-row flex-wrap items-center gap-x-2.5 pb-2">
      <Text className="text-[15px] text-soft">Know this first:</Text>
      {topics.map((topic) => {
        const prefetch = () => {
          prefetchTrick(topic.name);
        };
        return (
          <Link key={topic.name} href={trickPath(topic)} asChild>
            <Pressable
              onPressIn={prefetch}
              onHoverIn={prefetch}
              className="min-h-9 shrink flex-row items-center gap-0.5 active:opacity-70 web:transition web:duration-150 web:hover:opacity-80"
            >
              <Text className="shrink text-[15px] leading-5 font-semibold">
                {topic.title}
              </Text>
              <ChevronRight size={16} color={colors.soft} />
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
};
