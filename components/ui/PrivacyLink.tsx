import { Text } from "~/components/ui/Text";
import { Link } from "expo-router";
import { View } from "react-native";

/** The law wants it on the home page, and wherever we ask for someone's details. */
export const PrivacyLink = ({ className }: { className?: string }) => (
  // On iPhone a link doesn't take a place of its own.
  <View className={className}>
    <Link href="/privacy">
      <Text className="text-[15px] text-soft underline">Privacy policy</Text>
    </Link>
  </View>
);
