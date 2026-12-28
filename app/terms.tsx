import { ReactNode } from "react";
import { useContact } from "~/api/contact";
import { useMembership } from "~/api/membership";
import { ContactDetails } from "~/components/ui/ContactDetails";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { TERMS_VERSION } from "~/lib/membership";
import { store } from "~/modules/store";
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
        <ContactDetails hasName={false} />
      </Section>
      <Section title="Membership">
        It is for one student. On our website it costs $10 a month, charged to
        your card. In the iPhone app Apple charges your Apple Account the price
        it shows before you buy. You pay when you join and every month after
        that, until you cancel.
      </Section>
      <Section title="Canceling">
        Cancel at any time: under Account if you joined on our website, or in
        your iPhone’s settings, under your name and Subscriptions, if you joined
        in the app. You keep the membership until the end of the month you paid
        for, and aren’t charged again. Deleting the account ends payments on our
        website, but not payments to Apple, so cancel those first.
      </Section>
      <Section title="Refunds">
        If you paid on our website, ask within 14 days of a charge and we’ll
        give that charge back, for any reason. If we call off all the
        competitions in a month, we’ll refund that month, and you don’t have to
        ask. If you paid Apple, Apple decides: ask at reportaproblem.apple.com.
      </Section>
      <Section title="Price changes">
        We’ll email you at least 30 days before a new price on our website, and
        Apple tells you about a new price in the app. You can cancel first.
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
      <Section title="The iPhone app">
        For the app itself, Apple’s standard license agreement also applies:
        apple.com/legal/internet-services/itunes/dev/stdeula
      </Section>
      <Section title="Law">Texas law applies.</Section>
    </>
  );
};

export default function TermsScreen() {
  const { data, isError, refetch } = useMembership();
  return (
    <PlainPage title="Terms" parent="/membership" isText>
      {!data ? (
        <Loading failed={isError} onRetry={() => void refetch()} />
      ) : data.is_on && (Platform.OS === "web" || store) ? (
        <Terms />
      ) : (
        <Text className="leading-6">There are no terms yet.</Text>
      )}
    </PlainPage>
  );
}
