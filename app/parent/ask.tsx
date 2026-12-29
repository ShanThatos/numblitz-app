import { ReactNode, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { askParent, enterParentsCode, useParentsYes } from "~/api/parent";
import { useProfile } from "~/api/profile";
import { messageFor } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { StudentForm } from "~/components/screens/student/StudentForm";
import { CodeStep } from "~/components/screens/tournament/CodeStep";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import useGoBack from "~/hooks/use-go-back";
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
  <View className="flex-row flex-wrap items-center gap-x-6">
    <TextLink onPress={onSignOut}>Sign Out</TextLink>
    {isOlder && (
      <Link href="/profile">
        <Text className="text-[15px] text-soft underline">
          Account Settings
        </Text>
      </Link>
    )}
    <PrivacyLink />
  </View>
);

/** A parent who just signed in with their own address has no second code to type. */
const SameAddress = ({
  id,
  email,
  onAgreed,
  onChange,
  wayOut,
}: {
  id: string;
  email: string;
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
        We emailed <Text className="text-lg font-bold">{email}</Text> what we
        save and who gets it. You just signed in with this address, so there’s
        no code to type.
      </Text>
      <Text className="text-lg leading-7">
        By saying yes, you confirm that you’re the parent or guardian and that
        your student may use NumBlitz and its AI math tutor.
      </Text>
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
  /** An adult who uses the account alone gets the same email and code (the owner's wish). */
  const [isAdult, setIsAdult] = useState(false);
  /** To send it to another address. */
  const [isChanging, setIsChanging] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  const [isLeaving, setIsLeaving] = useState(false);

  const refresh = () => client.invalidateQueries({ queryKey: ["parents-yes"] });
  /** The tutor, tests and competitions open with it too. */
  const onAgreed = () => void client.invalidateQueries();
  const known = yes.data?.state === "none" ? yes.data.email : null;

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
    return <Redirect href={isLeaving ? "/" : "/profile"} />;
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
            ? "Pick the grade that you want to practice or teach."
            : "We use the grade to pick the right topics and tests."}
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
      setEmail(to);
      setIsAdult(!!isSelf);
      setIsChanging(true);
    };
    if (!needsCode)
      return (
        <SameAddress
          id={id}
          email={to}
          onChange={change}
          {...{ onAgreed, wayOut }}
        />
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
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{to}</Text>. By entering it, you
            confirm that{" "}
            {isSelf
              ? "you’re 18 or older and only you will use this account, with its AI math tutor."
              : "you’re the parent or guardian and that your student may use NumBlitz and its AI math tutor."}
          </Text>
          {!isSelf && (
            <Text className="leading-6 text-soft">
              Is the parent somewhere else? The email also has a link to say yes
              from their phone.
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
        {isAdult
          ? "NumBlitz is made for students, so adults get a code by email too. "
          : "A parent has to say yes before we save anything for a student. "}
        {!isAdult && <>We’ll email {known ? "a code to " : "them a code"}</>}
        {known && <Text className="text-lg font-bold">{known}</Text>}
        {!isAdult && ". "}You only do this once.
      </Text>
      {!known && !isAdult && (
        <Text className="leading-6 text-soft">
          Are you the parent? Use your own email here.
        </Text>
      )}
      {!known && (
        <TextField
          key={isAdult ? "adult" : "parent"}
          label={isAdult ? "Your Email" : "Parent’s Email"}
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
      {!known && (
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
