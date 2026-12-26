import { ReactNode, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Membership, openStripe, useMembership } from "~/api/membership";
import { messageFor } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { AccessCode } from "~/components/screens/membership/AccessCode";
import { SignUpStudent } from "~/components/screens/membership/SignUpStudent";
import { SignInChoices } from "~/components/screens/profile/SignInChoices";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { membershipDay, TERMS_VERSION } from "~/lib/membership";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Link, useLocalSearchParams } from "expo-router";
import { Check } from "lucide-react-native";
import { Platform, Pressable, View } from "react-native";

const Paragraph = ({ children }: { children: ReactNode }) => (
  <Text className="leading-6">{children}</Text>
);

const TermsLink = () => (
  <Link href="/terms">
    <Text className="text-[15px] text-soft underline">Terms</Text>
  </Link>
);

const Included = ({ hasPrints }: { hasPrints: boolean }) => {
  const colors = useColors();
  return (
    <View className="gap-2.5">
      {[
        "A short list of what to practice, from the problems they miss",
        "Timed practice tests, with solutions right after",
        "Every Saturday competition",
        ...(hasPrints
          ? ["Tests to print, with answer keys and solutions"]
          : []),
      ].map((text) => (
        <View key={text} className="flex-row gap-3">
          <Check size={22} color={colors.fg} />
          <Text className="flex-1 leading-6">{text}</Text>
        </View>
      ))}
      <Paragraph>
        All tricks and their quizzes stay free for everyone.
      </Paragraph>
    </View>
  );
};

/** Whoever pays must say yes to the monthly charge first, and it can't be ticked for them. */
const Join = () => {
  const colors = useColors();
  const [agrees, setAgrees] = useState(false);
  const [isReminded, setIsReminded] = useState(false);
  const pay = useMutation({
    mutationFn: () =>
      openStripe("/checkout", { plan: "month", terms: TERMS_VERSION }),
  });
  return (
    <View className="gap-4">
      <Paragraph>
        $10 a month for one student. It renews every month until you cancel.
        Cancel any time on your profile page. If you change your mind, ask
        within 14 days of a charge and we’ll give it back.
      </Paragraph>
      <View className="flex-row gap-3">
        <Pressable
          role="checkbox"
          aria-checked={agrees}
          aria-label="I’m 18 or older, and I agree to the monthly charge and the terms."
          hitSlop={10}
          className={cn(
            "h-7 w-7 items-center justify-center rounded-lg border-2 border-fg",
            agrees && "bg-strong",
          )}
          onPress={() => {
            setAgrees(!agrees);
            setIsReminded(false);
          }}
        >
          {agrees && (
            <Check size={18} strokeWidth={3} color={colors.onstrong} />
          )}
        </Pressable>
        <Text
          className="flex-1 leading-6"
          onPress={() => {
            setAgrees(!agrees);
            setIsReminded(false);
          }}
        >
          I’m 18 or older, and I agree to the monthly charge and the{" "}
          <Link href="/terms">
            <Text className="underline font-semibold">terms</Text>
          </Link>
          .
        </Text>
      </View>
      <Problem>
        {isReminded
          ? "Please tick the box first."
          : pay.error
            ? messageFor(pay.error)
            : ""}
      </Problem>
      <Button
        // Stripe's page opens a moment later.
        loading={pay.isPending || pay.isSuccess}
        onPress={() => {
          if (agrees) pay.mutate();
          else setIsReminded(true);
        }}
      >
        Pay $10 a month
      </Button>
      <Text className="text-[15px] leading-[21px] text-soft">
        You pay on a page of Stripe, a payment company. We never see your card
        number. Students, please ask a parent to do this.
      </Text>
    </View>
  );
};

const Payment = ({
  payment,
  freeUntil,
}: {
  payment: NonNullable<Membership["payment"]>;
  freeUntil: string | null;
}) => {
  const open = useMutation({
    mutationFn: (cancel: boolean) => openStripe("/manage", { cancel }),
  });
  const { failed, ends_at: endsAt, renews_at: renewsAt } = payment;
  const button = (
    cancel: boolean,
    label: string,
    look: "strong" | "outline",
  ) => (
    <Button
      look={look}
      loading={open.isPending && open.variables === cancel}
      disabled={open.isPending}
      onPress={() => {
        open.mutate(cancel);
      }}
    >
      {label}
    </Button>
  );
  return (
    <View className="gap-5">
      <View className="gap-1 rounded-[18px] border-2 border-fg bg-pale px-4 py-3.5">
        <Text className="text-[19px] leading-7 font-semibold">
          {failed
            ? "Your last payment didn’t go through"
            : endsAt
              ? `Your membership ends ${membershipDay(endsAt)}`
              : "You’re a member"}
        </Text>
        <Paragraph>
          {failed
            ? "Please check your card. We’ll also try it again over the next days."
            : endsAt
              ? "It’s canceled, and we won’t charge you again. Everything works until then."
              : `The next $10 is due ${membershipDay(renewsAt)}.`}
        </Paragraph>
      </View>
      {freeUntil && !endsAt && (
        <Paragraph>
          You also have the membership for free until {membershipDay(freeUntil)}
          . Cancel if you don’t want to pay as well.
        </Paragraph>
      )}
      <View className="gap-3">
        {button(
          false,
          failed
            ? "Change your card"
            : endsAt
              ? "Keep the membership"
              : "Card and receipts",
          failed || endsAt ? "strong" : "outline",
        )}
        {!endsAt && button(true, "Cancel the membership", "outline")}
      </View>
      <Problem>{open.error ? messageFor(open.error) : ""}</Problem>
      <Text className="text-[15px] leading-[21px] text-soft">
        Do you want a charge from the last 14 days back?{" "}
        <Link href="/support">
          <Text className="text-[15px] underline">Write to us</Text>
        </Link>
        .
      </Text>
    </View>
  );
};

const Free = ({ until }: { until: string }) => (
  <View className="gap-1 rounded-[18px] border-2 border-fg bg-pale px-4 py-3.5">
    <Text className="text-[19px] leading-7 font-semibold">
      You’re a member for free until {membershipDay(until)}
    </Text>
    <Paragraph>It ends by itself, and we won’t charge you.</Paragraph>
  </View>
);

const Content = ({
  membership,
  onChange,
}: {
  membership: Membership;
  onChange: () => Promise<unknown>;
}) => {
  const { session } = useSession();
  const {
    payment,
    free_until: freeUntil,
    prints_locked: hasPrints,
  } = membership;
  // The iPhone app sells nothing, so it can't say how to pay.
  const isShop = Platform.OS === "web" && membership.is_on;

  if (payment && Platform.OS === "web")
    return (
      <>
        <SignUpStudent />
        <Payment payment={payment} freeUntil={freeUntil} />
      </>
    );
  if (freeUntil) {
    return (
      <>
        <Free until={freeUntil} />
        <SignUpStudent />
        <Included hasPrints={hasPrints} />
      </>
    );
  }
  if (!isShop) return <Paragraph>There is nothing to see here yet.</Paragraph>;
  return (
    <>
      <Text className="text-[33px] leading-10 font-bold">
        $10 <Text className="text-lg font-medium">a month for one student</Text>
      </Text>
      <Included hasPrints={hasPrints} />
      {!session ? (
        <>
          <Paragraph>First sign in to the student’s account.</Paragraph>
          <SignInChoices to="/membership" />
        </>
      ) : membership.can_pay ? (
        <Join />
      ) : (
        <Paragraph>You can’t join just now. Please try again later.</Paragraph>
      )}
      {session && <AccessCode onRedeemed={onChange} />}
      <Text className="text-[15px] leading-[21px] text-soft">
        The membership works on this website, on any phone, tablet or computer.
        The iPhone app has the tricks and quizzes.
      </Text>
    </>
  );
};

/** What a parent sees before paying, and where they cancel. */
export default function MembershipScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { data, isError, refetch } = useMembership({
    cameBack: from === "stripe",
  });
  return (
    <PlainPage title="NumBlitz membership" parent="/profile">
      {data ? (
        <>
          {data.is_test && data.is_on && (
            <Text className="self-start rounded-xl bg-ink px-3 py-1.5 text-coral font-semibold">
              Test: no real money
            </Text>
          )}
          <Content membership={data} onChange={refetch} />
          {data.is_owner && (
            <Link href="/membership/give" className="self-start py-1">
              <Text className="underline font-semibold">Give it for free</Text>
            </Link>
          )}
          <View className="flex-row gap-5">
            <PrivacyLink />
            {data.is_on && <TermsLink />}
          </View>
        </>
      ) : (
        <Loading failed={isError} onRetry={() => void refetch()} />
      )}
    </PlainPage>
  );
}
