import { Text } from "~/components/ui/Text";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { Search } from "lucide-react-native";
import { Pressable } from "react-native";

/** It always stands on coral. */
export const SearchLink = ({ className }: { className?: string }) => {
  return (
    <Link href="/search" asChild>
      <Pressable
        className={cn(
          "h-[54px] flex-row items-center gap-2.5 rounded-2xl bg-tile px-3.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150",
          className,
        )}
      >
        <Search size={22} strokeWidth={2.4} color="#5E4B47" />
        <Text numberOfLines={1} className="shrink text-[17px] text-[#5E4B47]">
          Type a problem or a topic
        </Text>
      </Pressable>
    </Link>
  );
};
