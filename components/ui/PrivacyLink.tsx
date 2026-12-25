import { Text } from "~/components/ui/Text";
import { Link } from "expo-router";

/** The law wants it on the home page, and wherever we ask for someone's details. */
export const PrivacyLink = ({ className }: { className?: string }) => (
  <Link
    href="https://shanthatos.dev/numblitz-privacy-policy"
    target="_blank"
    className={className}
  >
    <Text className="text-[15px] text-soft underline">Privacy policy</Text>
  </Link>
);
