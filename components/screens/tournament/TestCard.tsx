import { ReactNode } from "react";
import { Text } from "~/components/ui/Text";
import { View } from "react-native";

/** One test, with a button for what to do next. */
export const TestCard = ({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) => (
  <View className="min-h-[72px] flex-row items-center gap-3 rounded-[18px] border border-line bg-card px-4 py-2.5">
    <View className="flex-1">
      <Text className="text-[19px] font-semibold">{title}</Text>
      <Text className="text-[15px] text-soft">{note}</Text>
    </View>
    {children}
  </View>
);
