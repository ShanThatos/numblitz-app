import { ContactEmail } from "~/components/ui/ContactDetails";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";

/** For a student whose parent asked us to turn the tutor off. */
export const TurnedOff = () => (
  <PlainPage title="The tutor is off" parent="/">
    <Text className="text-lg leading-7">
      A parent asked us to turn it off. To turn it on again, they can email us:
    </Text>
    <ContactEmail />
  </PlainPage>
);
