import { ReactNode } from "react";
import { Text } from "~/components/ui/Text";
import { View } from "react-native";

export const Note = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <View className="gap-1.5 rounded-2xl border-2 border-coral bg-card px-3.5 py-3">
    <Text className="font-bold">{title}</Text>
    {children}
  </View>
);
