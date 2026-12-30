import { ContactDetails } from "~/components/ui/ContactDetails";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { ACCOUNT } from "~/lib/account";
import { Link } from "expo-router";
import { Platform } from "react-native";

/** The App Store leads here. */
export default function SupportScreen() {
  return (
    <PlainPage title="Help" parent={ACCOUNT}>
      <Text className="text-lg leading-7">
        Questions or problems? Contact us:
      </Text>
      <ContactDetails />
      <Text className="text-lg leading-7">
        Parents: see your student’s progress, turn the AI tutor off or delete
        the account on your{" "}
        <Link href="/parent" className="underline">
          parent page
        </Link>
        .
      </Text>
      {/* The iPhone app can't say how to become a member. */}
      {Platform.OS === "web" && (
        <Text className="text-lg leading-7">
          Members can cancel anytime under Account.{" "}
          <Link href="/membership" className="underline">
            See the membership
          </Link>
        </Text>
      )}
      <PrivacyLink />
    </PlainPage>
  );
}
