import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { Search } from "lucide-react-native";
import { Pressable } from "react-native";

export const SearchLink = ({ className }: { className?: string }) => {
  const colors = useColors();
  return (
    <Link href="/search" asChild>
      <Pressable
        className={cn(
          "h-[54px] flex-row items-center gap-2.5 rounded-2xl border-2 border-tick bg-card px-3.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150",
          className,
        )}
      >
        <Search size={22} strokeWidth={2.4} color={colors.soft} />
        <Text numberOfLines={1} className="shrink text-[17px] text-soft">
          Type a problem or a trick
        </Text>
      </Pressable>
    </Link>
  );
};
