import { Text } from "~/components/ui/Text";
import { View } from "react-native";

/** A big number on coral, with two short lines beside it. */
export const BigCount = ({
  count,
  lines,
}: {
  count: number;
  lines: [string, string];
}) => (
  <View className="flex-row flex-wrap items-end gap-x-3.5 gap-y-1">
    <Text className="text-[80px] leading-[84px] tracking-tighter text-ink font-bold">
      {count}
    </Text>
    <View className="pb-2">
      {lines.map((line) => (
        <Text
          key={line}
          className="text-[17px] leading-[23px] text-ink font-medium"
        >
          {line}
        </Text>
      ))}
    </View>
  </View>
);
