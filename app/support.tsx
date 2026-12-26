import { ContactDetails } from "~/components/ui/ContactDetails";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";

/** The App Store leads here. */
export default function SupportScreen() {
  return (
    <PlainPage title="Help" parent="/profile">
      <Text className="text-lg leading-7">
        Questions or problems? Contact us:
      </Text>
      <ContactDetails />
      <PrivacyLink />
    </PlainPage>
  );
}
