import { ReactNode } from "react";
import { Text } from "~/components/ui/Text";
import { View } from "react-native";

export const Part = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <View className="gap-3">
    <Text role="heading" aria-level={2} className="text-xl font-bold">
      {title}
    </Text>
    {children}
  </View>
);
