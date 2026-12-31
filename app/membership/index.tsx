import { ReactNode, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Membership, openStripe, useMembership } from "~/api/membership";
import { useHasTutor } from "~/api/sections";
import { messageFor } from "~/api/tournaments";
import { useTricks } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { AccessCode } from "~/components/screens/membership/AccessCode";
import {
  AppPrice,
  BuyInApp,
  ManageInApp,
} from "~/components/screens/membership/BuyInApp";
import { SignInChoices } from "~/components/screens/profile/SignInChoices";
import { FinishSignUp } from "~/components/screens/student/FinishSignUp";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { ACCOUNT } from "~/lib/account";
import { membershipDay, TERMS_VERSION } from "~/lib/membership";
import { signInFor } from "~/lib/signIn";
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
  const { data: topics } = useTricks();
  const hasTutor = useHasTutor();
  return (
    <View className="gap-2.5">
      {[
        // Everyone has them in the iPhone app.
        ...(Platform.OS === "web" && topics?.some((x) => x.for_members)
          ? ["Practice and quizzes on every topic, including the harder ones"]
          : []),
        ...(hasTutor
          ? ["An AI math tutor that guides students to the answer"]
          : []),
        "Virtual practice tests with instant solutions",
        // The app doesn't have them yet.
        ...(Platform.OS === "web"
          ? ["Custom quizzes on the topics you pick, on screen"]
          : []),
        "A short list of topics to practice, based on missed problems",
        "Every weekly competition, with a score and a rank",
        ...(hasPrints
          ? ["New tests and custom quizzes to print, with answer keys"]
          : []),
      ].map((text) => (
        <View key={text} className="flex-row gap-3">
          <Check size={22} color={colors.fg} />
          <Text className="flex-1 leading-6">{text}</Text>
        </View>
      ))}
      <Paragraph>Every explanation is free for everyone.</Paragraph>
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
        Pay $10 a Month
      </Button>
      <Text className="text-[15px] leading-[21px] text-soft">
        You pay through Stripe, and we never see your card number. Students,
        please ask a parent. What you buy here also works in the newest version
        of the iPhone app.
      </Text>
    </View>
  );
};

type Paid = NonNullable<Membership["payment"]>;

const PaymentCard = ({
  state,
  children,
}: {
  state: string;
  children: string;
}) => (
  <View className="gap-1 rounded-[18px] border-2 border-coral bg-pale px-4 py-3.5">
    <Text className="text-[19px] leading-7 font-semibold">{state}</Text>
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
        state={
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
        state={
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
            ? "Change Your Card"
            : endsAt
              ? "Keep the Membership"
              : "Card and Receipts",
          failed || endsAt ? "strong" : "outline",
        )}
        {!endsAt && button(true, "Cancel the Membership", "outline")}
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
  <PaymentCard state={`Free membership until ${membershipDay(until)}`}>
    It ends on its own, and you won’t be charged.
  </PaymentCard>
);

/**
 * The last step. The page around it already speaks of the finished subscription
 * (the owner's wish, December 28, 2026), so turning on paying changes only this.
 */
const Subscribe = ({
  isOn,
  canPay,
  onRedeemed,
}: {
  isOn: boolean;
  canPay: boolean;
  onRedeemed: () => Promise<unknown>;
}) => {
  const { session } = useSession();
  const [isTold, setIsTold] = useState(false);
  if (!isOn)
    return (
      <>
        {isTold ? (
          <View
            role="alert"
            className="gap-1 rounded-[18px] border-2 border-coral bg-pale px-4 py-3.5"
          >
            <Text className="text-[19px] leading-7 font-semibold">
              Subscriptions open soon
            </Text>
            <Paragraph>
              You can’t pay yet. If you have a membership code, use it here.
            </Paragraph>
          </View>
        ) : (
          <Button
            onPress={() => {
              setIsTold(true);
            }}
          >
            Subscribe
          </Button>
        )}
        {!session && !isTold && (
          <Text className="text-center">
            Already a member?{" "}
            <Link href={signInFor("/membership")}>
              <Text className="underline font-semibold">Sign in</Text>
            </Link>
          </Text>
        )}
        <AccessCode
          key={String(isTold)}
          opensFirst={isTold}
          onRedeemed={onRedeemed}
        />
      </>
    );
  return (
    <>
      {!session ? (
        <>
          <Paragraph>To subscribe, sign in to the student’s account.</Paragraph>
          <SignInChoices to="/membership" />
        </>
      ) : canPay ? (
        <Join />
      ) : (
        <Paragraph>
          You can’t subscribe just now. Please try again later.
        </Paragraph>
      )}
      {session && <AccessCode onRedeemed={onRedeemed} />}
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
        <FinishSignUp />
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
        <FinishSignUp />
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
  return (
    <>
      <View className="gap-1">
        <Text className="text-[33px] leading-10 font-bold">
          $10{" "}
          <Text className="text-lg font-medium">a month for one student</Text>
        </Text>
        <Paragraph>Cancel anytime.</Paragraph>
      </View>
      <Included hasPrints={hasPrints} />
      <Subscribe
        isOn={membership.is_on}
        canPay={membership.can_pay}
        onRedeemed={onChange}
      />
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
    <PlainPage title="NumBlitz Membership" parent={ACCOUNT}>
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
              <Text className="underline font-semibold">Give It for Free</Text>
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
