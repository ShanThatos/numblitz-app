import { ReactNode } from "react";
import { useContact } from "~/api/contact";
import { useMembership } from "~/api/membership";
import { ContactDetails } from "~/components/ui/ContactDetails";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { TERMS_VERSION } from "~/lib/membership";
import { DateTime } from "luxon";
import { Platform, View } from "react-native";

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <View className="gap-2">
    <Text
      role="heading"
      aria-level={2}
      className="text-xl leading-7 font-semibold"
    >
      {title}
    </Text>
    {typeof children === "string" ? (
      <Text className="leading-6">{children}</Text>
    ) : (
      children
    )}
  </View>
);

/** Whoever pays agrees to these, so change `TERMS_VERSION` with every change here. */
const Terms = () => {
  const { data: contact } = useContact();
  return (
    <>
      <Text className="text-soft">
        Last updated: {DateTime.fromISO(TERMS_VERSION).toFormat("LLLL d, yyyy")}
      </Text>
      <Section title="Who we are">
        <Text className="leading-6">
          {contact
            ? `NumBlitz is run by ${contact.company ?? contact.name}.`
            : "How to reach us:"}
        </Text>
        <ContactDetails />
      </Section>
      <Section title="Membership">
        It costs $10 a month for one student. We charge your card when you join
        and every month after that, until you cancel.
      </Section>
      <Section title="Canceling">
        Cancel on your profile page at any time. You keep the membership until
        the end of the month you paid for, and we don’t charge you again.
        Deleting the account also ends the membership.
      </Section>
      <Section title="Refunds">
        Ask within 14 days of a charge and we’ll give that charge back, for any
        reason. If we call off all the competitions in a month, we’ll refund
        that month without being asked.
      </Section>
      <Section title="Price changes">
        We’ll email you at least 30 days before a new price. You can cancel
        first.
      </Section>
      <Section title="Fair competition">
        Students work alone, without a calculator or other help. We may remove a
        result that breaks this rule.
      </Section>
      <Section title="What we can’t promise">
        We work to keep NumBlitz right and running, but it can have mistakes or
        stop for a while. It doesn’t guarantee a score or a place at any
        contest.
      </Section>
      <Section title="Children’s information">
        <Text className="leading-6">
          The privacy policy says what we keep. A parent can see it, delete it
          or take back their permission at any time.
        </Text>
        <PrivacyLink />
      </Section>
      <Section title="Law">Texas law applies.</Section>
    </>
  );
};

export default function TermsScreen() {
  const { data, isError, refetch } = useMembership();
  return (
    <PlainPage
      title="NumBlitz terms"
      parent="/membership"
      className="max-w-[640px] gap-7"
    >
      {!data ? (
        <Loading failed={isError} onRetry={() => void refetch()} />
      ) : data.is_on && Platform.OS === "web" ? (
        <Terms />
      ) : (
        <Text className="leading-6">There is nothing to see here yet.</Text>
      )}
    </PlainPage>
  );
}
