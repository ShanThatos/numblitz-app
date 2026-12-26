import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Href, Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Text } from "./Text";

/** Links below each other in one card. */
export function LinkRows({
  rows,
}: {
  rows: {
    /** Only needed if titles repeat. */
    key?: string;
    title: string;
    note?: string;
    /** Stands at the end of the row. */
    value?: string;
    href: Href;
  }[];
}) {
  const colors = useColors();
  return (
    <View className="overflow-hidden rounded-[18px] border border-line bg-card">
      {rows.map(({ key, title, note, value, href }, i) => (
        <Link key={key ?? title} href={href} asChild>
          <Pressable
            className={cn(
              "min-h-[54px] flex-row items-center gap-3 py-2.5 pl-4 pr-3 active:opacity-70",
              i > 0 && "border-t border-line",
            )}
          >
            <View className="flex-1">
              <Text className="text-[17px] font-semibold">{title}</Text>
              {note && <Text className="text-[15px] text-soft">{note}</Text>}
            </View>
            {value && <Text className="font-semibold">{value}</Text>}
            <ChevronRight size={20} color={colors.soft} />
          </Pressable>
        </Link>
      ))}
    </View>
  );
}
