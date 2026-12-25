import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { ChevronRight, Trophy } from "lucide-react-native";
import { Pressable } from "react-native";

export const CompetitionsLink = ({ className }: { className?: string }) => {
  const colors = useColors();
  return (
    <Link href="/tournament" asChild>
      <Pressable
        className={cn(
          "h-12 flex-row items-center gap-2.5 rounded-2xl border border-line bg-card px-3.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150",
          className,
        )}
      >
        <Trophy size={20} strokeWidth={2.4} color={colors.fg} />
        <Text className="flex-1 font-semibold">Saturday competitions</Text>
        <ChevronRight size={20} color={colors.soft} />
      </Pressable>
    </Link>
  );
};
