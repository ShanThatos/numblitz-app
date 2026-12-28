import { ReactNode, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Membership, openStripe, useMembership } from "~/api/membership";
import { useMySections } from "~/api/sections";
import { messageFor, useTournaments } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { AccessCode } from "~/components/screens/membership/AccessCode";
import {
  AppPrice,
  BuyInApp,
  ManageInApp,
} from "~/components/screens/membership/BuyInApp";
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
import { store } from "~/modules/store";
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
  // Not worth paying for while the competitions are free.
  const { data } = useTournaments();
  const hasTutor = useMySections().includes("tutor");
  const isForMembers = data?.contests.some((x) => x.members_only);
  return (
    <View className="gap-2.5">
      {[
        "A short list of tricks to practice, based on missed problems",
        "Virtual practice tests with instant solutions",
        ...(hasTutor
          ? ["An AI math tutor that guides students to the answer"]
          : []),
        ...(isForMembers ? ["Every weekly competition"] : []),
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
        We charge your card $10 today and every month until you cancel. Cancel
        any time under Account. For a full refund, ask within 14 days of a
        charge.
      </Paragraph>
      <View className="flex-row gap-3">
        <Pressable
          role="checkbox"
          aria-checked={agrees}
          aria-label="I’m 18 or older, and I agree to the monthly charge and the terms."
          hitSlop={10}
          className={cn(
            "h-7 w-7 items-center justify-center rounded-lg border-2 border-soft",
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
        You pay through Stripe, and we never see your card number. Students,
        please ask a parent.
      </Text>
    </View>
  );
};

type Paid = NonNullable<Membership["payment"]>;

const PaymentCard = ({
  title,
  children,
}: {
  title: string;
  children: string;
}) => (
  <View className="gap-1 rounded-[18px] border-2 border-coral bg-pale px-4 py-3.5">
    <Text className="text-[19px] leading-7 font-semibold">{title}</Text>
    <Paragraph>{children}</Paragraph>
  </View>
);

/** A payment is changed and canceled only where it was made. */
const PaidElsewhere = ({ payment }: { payment: Paid }) => {
  const { by, failed, ends_at: endsAt, renews_at: renewsAt } = payment;
  const isApple = by === "apple";
  const canManage = isApple && !!store;
  return (
    <View className="gap-5">
      <PaymentCard
        title={
          failed
            ? "Your last payment didn’t go through"
            : endsAt
              ? `Your membership ends ${membershipDay(endsAt)}`
              : "You’re a member"
        }
      >
        {failed
          ? isApple
            ? "Please check how you pay Apple. Apple will also try again."
            : "Please check your card on our website."
          : endsAt
            ? "It’s canceled, and you won’t be charged again. Everything works until then."
            : `The next payment is on ${membershipDay(renewsAt)}.`}
      </PaymentCard>
      {canManage ? (
        <ManageInApp />
      ) : (
        <Paragraph>
          {isApple
            ? "You pay through Apple. To cancel, open Settings on your iPhone, tap your name, then Subscriptions."
            : "You joined on our website, so change or cancel it there, under Account."}
        </Paragraph>
      )}
      {isApple && (
        <Text className="text-[15px] leading-[21px] text-soft">
          Want a refund? Apple decides about it, at reportaproblem.apple.com.
        </Text>
      )}
    </View>
  );
};

const Payment = ({
  payment,
  freeUntil,
}: {
  payment: Paid;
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
      <PaymentCard
        title={
          failed
            ? "Your last payment didn’t go through"
            : endsAt
              ? `Your membership ends ${membershipDay(endsAt)}`
              : "You’re a member"
        }
      >
        {failed
          ? "Please check your card. We’ll also try again in the next few days."
          : endsAt
            ? "It’s canceled, and we won’t charge you again. Everything works until then."
            : `We’ll charge your card $10 on ${membershipDay(renewsAt)}.`}
      </PaymentCard>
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
        Want a refund?{" "}
        <Link href="/support">
          <Text className="text-[15px] underline">Contact us</Text>
        </Link>{" "}
        within 14 days of the charge.
      </Text>
    </View>
  );
};

const Free = ({ until }: { until: string }) => (
  <PaymentCard title={`Free membership until ${membershipDay(until)}`}>
    It ends on its own, and you won’t be charged.
  </PaymentCard>
);

/** While nobody can pay, a code from the owner is the only way in. It names no price. */
const WithCode = ({
  hasPrints,
  onChange,
}: {
  hasPrints: boolean;
  onChange: () => Promise<unknown>;
}) => {
  const { session } = useSession();
  return (
    <>
      <Paragraph>With a membership code, a student gets:</Paragraph>
      <Included hasPrints={hasPrints} />
      {session ? (
        <AccessCode opensFirst onRedeemed={onChange} />
      ) : (
        <>
          <Paragraph>
            To use your code, sign in to the student’s account.
          </Paragraph>
          <SignInChoices to="/membership" />
        </>
      )}
    </>
  );
};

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
  // An app that doesn't sell it can't open what was paid for elsewhere.
  if (payment && (Platform.OS === "web" || store))
    return (
      <>
        <SignUpStudent />
        {payment.by === "stripe" && Platform.OS === "web" ? (
          <Payment payment={payment} freeUntil={freeUntil} />
        ) : (
          <PaidElsewhere payment={payment} />
        )}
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
  // The iPhone app can't take a code, and sells through Apple only.
  if (Platform.OS !== "web")
    return membership.can_buy && store ? (
      <>
        <AppPrice />
        <Included hasPrints={false} />
        {session ? (
          <BuyInApp />
        ) : (
          <>
            <Paragraph>To join, sign in to the student’s account.</Paragraph>
            <SignInChoices to="/membership" />
          </>
        )}
      </>
    ) : (
      <Paragraph>This account doesn’t have a membership.</Paragraph>
    );
  if (!membership.is_on)
    return <WithCode hasPrints={hasPrints} onChange={onChange} />;
  return (
    <>
      <Text className="text-[33px] leading-10 font-bold">
        $10 <Text className="text-lg font-medium">a month for one student</Text>
      </Text>
      <Included hasPrints={hasPrints} />
      {!session ? (
        <>
          <Paragraph>To join, sign in to the student’s account.</Paragraph>
          <SignInChoices to="/membership" />
        </>
      ) : membership.can_pay ? (
        <Join />
      ) : (
        <Paragraph>You can’t join just now. Please try again later.</Paragraph>
      )}
      {session && <AccessCode onRedeemed={onChange} />}
      <Text className="text-[15px] leading-[21px] text-soft">
        What you buy here also works in the newest version of the iPhone app.
      </Text>
    </>
  );
};

/** Where a code is entered, what a parent sees before paying, and where they cancel. */
export default function MembershipScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { data, isError, refetch } = useMembership({
    cameBack: from === "stripe",
  });
  const queryClient = useQueryClient();
  return (
    <PlainPage title="NumBlitz membership" parent="/profile">
      {data ? (
        <>
          {data.is_test && data.is_on && (
            <Text className="self-start rounded-xl bg-deep px-3 py-1.5 text-[#fff] font-semibold">
              Test: no real money
            </Text>
          )}
          <Content
            membership={data}
            // A code also opens tests and competitions on other pages.
            onChange={() => queryClient.invalidateQueries()}
          />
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
