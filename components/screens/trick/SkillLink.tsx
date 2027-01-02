import { prefetchTrick } from "~/api/tricks";
import { Icon } from "~/components/ui/Icon";
import { Text } from "~/components/ui/Text";
import { skillPath } from "~/lib/trickPage";
import { Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable } from "react-native";

export const SkillLink = ({
  topic,
  children,
}: {
  topic: Parameters<typeof skillPath>[0];
  children: string;
}) => {
  const prefetch = () => {
    prefetchTrick(topic.name);
  };
  return (
    <Link href={skillPath(topic)} asChild>
      <Pressable
        onPressIn={prefetch}
        onHoverIn={prefetch}
        className="min-h-11 shrink flex-row items-center gap-1 self-start rounded-xl bg-pale py-1.5 pr-2.5 pl-3.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150 web:hover:opacity-80"
      >
        <Text className="shrink font-medium leading-5">{children}</Text>
        <Icon as={ChevronRight} size={18} className="text-soft" />
      </Pressable>
    </Link>
  );
};
