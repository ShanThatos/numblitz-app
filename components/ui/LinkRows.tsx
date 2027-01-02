import { Icon } from "~/components/ui/Icon";
import { cn } from "~/lib/utils";
import { Href, Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Text } from "./Text";

export function LinkRows({
  rows,
}: {
  rows: {
    key?: string;
    title: string;
    note?: string;
    value?: string;
    href: Href;
  }[];
}) {
  return (
    <View className="overflow-hidden rounded-[18px] border border-line bg-card">
      {rows.map(({ key, title, note, value, href }, i) => (
        <Link key={key ?? title} href={href} asChild>
          <Pressable
            className={cn(
              "min-h-[54px] flex-row items-center gap-3 py-2.5 pr-3 pl-4 active:opacity-70",
              i > 0 && "border-t border-line",
            )}
          >
            <View className="flex-1">
              <Text className="font-semibold text-[17px]">{title}</Text>
              {note && <Text className="text-[15px] text-soft">{note}</Text>}
            </View>
            {value && <Text className="font-semibold">{value}</Text>}
            <Icon as={ChevronRight} size={20} className="text-soft" />
          </Pressable>
        </Link>
      ))}
    </View>
  );
}
