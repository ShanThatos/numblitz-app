import { ReactNode } from "react";
import { prefetchTrick, Trick } from "~/api/tricks";
import { SectionLink } from "~/components/ui/SectionLink";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { drawerPath, trickPath } from "~/lib/trickPage";
import { Href, Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

const Row = ({
  href,
  isSection,
  onPressIn,
  children,
}: {
  href: Href;
  isSection?: boolean;
  onPressIn?: () => void;
  children: ReactNode;
}) => {
  const colors = useColors();
  const LinkTo = isSection ? SectionLink : Link;
  return (
    <LinkTo href={href} asChild>
      <Pressable
        onPressIn={onPressIn}
        onHoverIn={onPressIn}
        className="min-h-[46px] flex-row items-center gap-2 border-t border-line px-3.5 py-1.5 active:opacity-70 web:transition web:duration-150 web:hover:opacity-80"
      >
        <Text className="flex-1 leading-5 font-medium">{children}</Text>
        <ChevronRight size={18} color={colors.soft} />
      </Pressable>
    </LinkTo>
  );
};

/**
 * Google counts only links that a page shows, so without these a topic is hard
 * to find.
 */
export const Related = ({ trick }: { trick: Trick }) => {
  const { related, drawer } = trick;
  if (!related?.length) return null;
  const others = related.filter(
    ({ name }) => !trick.builds_on?.some((topic) => topic.name === name),
  );
  return (
    <View className="gap-3 pt-6">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Related Topics
      </Text>
      <View className="overflow-hidden rounded-[14px] border-[1.5px] border-line bg-card">
        <View className="-mt-px">
          {others.map((topic) => (
            <Row
              key={topic.name}
              href={trickPath(topic)}
              onPressIn={() => {
                prefetchTrick(topic.name);
              }}
            >
              {topic.title}
            </Row>
          ))}
          <Row
            isSection
            href={drawerPath(trick)}
          >{`All of ${drawer.title}`}</Row>
        </View>
      </View>
    </View>
  );
};
