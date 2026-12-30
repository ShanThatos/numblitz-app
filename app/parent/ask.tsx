import { ReactNode, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { askParent, enterParentsCode, useParentsYes } from "~/api/parent";
import { useProfile } from "~/api/profile";
import { messageFor } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { DeleteAccount } from "~/components/screens/profile/DeleteAccount";
import { StudentForm } from "~/components/screens/student/StudentForm";
import { CodeStep } from "~/components/screens/tournament/CodeStep";
import { Problem } from "~/components/screens/tournament/Problem";
import { AboutAi } from "~/components/screens/tutor/AboutAi";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import useGoBack from "~/hooks/use-go-back";
import { ACCOUNT } from "~/lib/account";
import { supabase } from "~/lib/clients";
import { looksLikeEmail } from "~/lib/tournament";
import { Link, Redirect } from "expo-router";
import { Pressable, View } from "react-native";

const TextLink = ({
  onPress,
  children,
}: {
  onPress: () => void;
  children: string;
}) => (
  <Pressable
    role="button"
    className="h-11 justify-center self-start active:opacity-60"
    onPress={onPress}
  >
    <Text className="text-[15px] text-soft underline">{children}</Text>
  </Pressable>
);

/** Under each step before the yes, which has no other way out. */
const WayOut = ({
  isOlder,
  onSignOut,
}: {
  /** An older account has something to delete, which its settings can do. */
  isOlder: boolean;
  onSignOut: () => void;
}) => (
  <View className="gap-3">
    <View className="flex-row flex-wrap items-center gap-x-6">
      <TextLink onPress={onSignOut}>Sign Out</TextLink>
      {isOlder && (
        <Link href={ACCOUNT}>
          <Text className="text-[15px] text-soft underline">
            Account Settings
          </Text>
        </Link>
      )}
      <PrivacyLink />
    </View>
    {/* The settings stay closed to a new account, and Apple wants this in the app (rule 5.1.1). */}
    {!isOlder && <DeleteAccount onDeleted={onSignOut} />}
  </View>
);

/** A parent who just signed in with their own address has no second code to type. */
const SameAddress = ({
  id,
  onAgreed,
  onChange,
  wayOut,
}: {
  id: string;
  onAgreed: () => void;
  onChange: () => void;
  wayOut: ReactNode;
}) => {
  const agree = useMutation({
    mutationFn: () => enterParentsCode(id),
    onSuccess: onAgreed,
  });
  return (
    <PlainPage title="Your Permission" hasBack={false}>
      <Text className="text-lg leading-7">
        You confirm you’re the parent or guardian and your student may use
        NumBlitz and its AI tutor. We emailed you the details.
      </Text>
      <AboutAi />
      <Problem>{agree.error ? messageFor(agree.error) : ""}</Problem>
      <View className="gap-3">
        <Button
          loading={agree.isPending}
          onPress={() => {
            agree.mutate();
          }}
        >
          Yes, I Give Permission
        </Button>
        <Button look="outline" onPress={onChange}>
          Use a Different Email
        </Button>
      </View>
      {wayOut}
    </PlainPage>
  );
};

/**
 * Opens by itself after the first sign-in. The law lets us save nothing about a child before the yes but
 * what it takes to ask for it, so the name and grade come last.
 */
export default function AskParentScreen() {
  const goBack = useGoBack("/");
  const client = useQueryClient();
  const { session, loading } = useSession();
  const profile = useProfile();
  const yes = useParentsYes({ isWatching: true });
  const [email, setEmail] = useState("");
  /**
   * An adult who uses the account alone gets the same email and code, always at the account's own address
   * (the owner's wishes). The server sends it nowhere else.
   */
  const [isAdult, setIsAdult] = useState(false);
  /** To send it to another address. */
  const [isChanging, setIsChanging] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  const [isLeaving, setIsLeaving] = useState(false);

  const refresh = () => client.invalidateQueries({ queryKey: ["parents-yes"] });
  /** The tutor, tests and competitions open with it too. */
  const onAgreed = () => void client.invalidateQueries();
  const parent = yes.data?.state === "none" ? yes.data.email : null;
  const known = parent ?? (isAdult ? session?.user.email : null);

  const send = async () => {
    const to = known ?? email.trim();
    if (!looksLikeEmail(to)) {
      setProblem("Check the email address.");
      return;
    }
    setIsSending(true);
    setProblem("");
    try {
      await askParent(to, isAdult);
      await refresh();
      setIsChanging(false);
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  if (!session && !loading)
    return <Redirect href={isLeaving ? "/" : ACCOUNT} />;
  if (!yes.data || !profile.data) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          parent="/"
          failed={yes.isError || profile.isError}
          onRetry={() => {
            void yes.refetch();
            void profile.refetch();
          }}
        />
      </View>
    );
  }

  if (yes.data.state === "agreed") {
    const { full_name: name, grade } = profile.data.data;
    return (
      <PlainPage
        title={yes.data.is_adult ? "What’s Your Name?" : "Who Is the Student?"}
        parent="/"
      >
        <Text className="text-lg leading-7">
          {yes.data.is_adult
            ? "Pick a grade to practice or teach."
            : "The grade picks the right topics and tests."}
        </Text>
        <StudentForm
          isAdult={yes.data.is_adult}
          first={{ name: name?.trim() ?? "", grade: grade ?? undefined }}
          onSaved={goBack}
        />
        <PrivacyLink />
      </PlainPage>
    );
  }
  const wayOut = (
    <WayOut
      isOlder={!yes.data.waits}
      onSignOut={() => {
        setIsLeaving(true);
        void supabase.auth.signOut({ scope: "local" });
      }}
    />
  );
  if (yes.data.state === "asked" && !isChanging) {
    const { id, email: to, needs_code: needsCode, is_adult: isSelf } = yes.data;
    const change = () => {
      setEmail(isSelf ? "" : to);
      setIsAdult(false);
      setIsChanging(true);
    };
    if (!needsCode)
      return (
        <SameAddress id={id} onChange={change} {...{ onAgreed, wayOut }} />
      );
    return (
      <PlainPage
        title={isSelf ? "Check Your Email" : "Check the Parent’s Email"}
        hasBack={false}
      >
        <CodeStep
          // A new code starts with an empty box.
          key={id}
          to={{ email: to }}
          id={id}
          action={isSelf ? "Confirm" : "Yes, I Give Permission"}
          onSend={() => askParent(to, isSelf)}
          onEnter={enterParentsCode}
          onEntered={onAgreed}
          onNewCode={() => void refresh()}
          onChangeEmail={change}
          changeAction={isSelf ? "Ask a Parent Instead" : undefined}
        >
          <Text className="text-lg leading-7">
            Sent to <Text className="text-lg font-bold">{to}</Text>. By entering
            the code, you confirm you’re{" "}
            {isSelf
              ? "18 or older and the only one using this account."
              : "the parent or guardian and your student may use NumBlitz and its AI tutor."}
          </Text>
          <AboutAi />
          {!isSelf && (
            <Text className="leading-6 text-soft">
              Parent not here? They can use the link in the email.
            </Text>
          )}
        </CodeStep>
        {wayOut}
      </PlainPage>
    );
  }
  return (
    <PlainPage
      title={isAdult ? "Confirm It’s You" : "A Parent’s Permission"}
      hasBack={false}
    >
      <Text className="text-lg leading-7">
        We’ll email{" "}
        {known ? (
          <>
            a code to <Text className="text-lg font-bold">{known}</Text>
          </>
        ) : (
          "a parent a code"
        )}
        , just once.
      </Text>
      {!known && (
        <Text className="leading-6 text-soft">
          Are you the parent? Use your own email.
        </Text>
      )}
      {!known && (
        <TextField
          label="Parent’s Email"
          defaultValue={email}
          onChangeText={(text) => {
            setEmail(text);
            setProblem("");
          }}
          onSubmitEditing={() => void send()}
          maxLength={200}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
      )}
      <Problem>{problem}</Problem>
      <Button loading={isSending} onPress={() => void send()}>
        Email the Code
      </Button>
      {!parent && (
        <TextLink
          onPress={() => {
            setIsAdult(!isAdult);
            setProblem("");
          }}
        >
          {isAdult ? "Ask a Parent Instead" : "I’m Over 18 and Using It Myself"}
        </TextLink>
      )}
      {wayOut}
    </PlainPage>
  );
}
