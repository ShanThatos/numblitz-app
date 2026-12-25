import { Text } from "~/components/ui/Text";
import { Link } from "expo-router";

export const PrivacyLink = () => (
  <Link href="https://shanthatos.dev/numblitz-privacy-policy" target="_blank">
    <Text className="text-[15px] text-soft underline">Privacy policy</Text>
  </Link>
);
