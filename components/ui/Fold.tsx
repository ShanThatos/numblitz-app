import { ReactNode, useState } from "react";
import { useColors } from "~/lib/theme";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Drawer, Turn } from "./motion";
import { Text } from "./Text";

/** A title that opens to show more. */
export function Fold({
  title,
  note = "",
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  const colors = useColors();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View>
      <Pressable
        role="button"
        aria-expanded={isOpen}
        className="min-h-[58px] flex-row items-center justify-between gap-3 rounded-[18px] border border-line bg-card pl-4 pr-3.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150"
        onPress={() => {
          setIsOpen(!isOpen);
        }}
      >
        <Text className="text-[17px] font-semibold">{title}</Text>
        <View className="flex-row items-center gap-2">
          <Text className="text-[15px] text-soft">{note}</Text>
          <Turn on={isOpen}>
            <ChevronDown size={22} color={colors.fg} />
          </Turn>
        </View>
      </Pressable>
      <Drawer open={isOpen}>
        <View className="pt-3">{children}</View>
      </Drawer>
    </View>
  );
}
