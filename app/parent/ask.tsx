import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { askParent, enterParentsCode, useParentsYes } from "~/api/parent";
import { useProfile } from "~/api/profile";
import { messageFor } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { dontAskForStudent } from "~/components/screens/student/AskForStudent";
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
import { looksLikeEmail } from "~/lib/tournament";
import { Redirect } from "expo-router";
import { View } from "react-native";

/** A parent who just signed in with their own address has no second code to type. */
const SameAddress = ({
  id,
  email,
  onAgreed,
  onChange,
}: {
  id: string;
  email: string;
  onAgreed: () => void;
  onChange: () => void;
}) => {
  const agree = useMutation({
    mutationFn: () => enterParentsCode(id),
    onSuccess: onAgreed,
  });
  return (
    <PlainPage title="Your Permission" parent="/">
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
      <PrivacyLink />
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
  /** To send it to another address. */
  const [isChanging, setIsChanging] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");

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
      await askParent(to);
      await refresh();
      setIsChanging(false);
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  const notNow = () => {
    // An older account goes on as before, so nobody asks it again on this device.
    if (session && yes.data?.waits === false)
      void dontAskForStudent(session.user.id).catch(console.error);
    goBack();
  };

  if (!session && !loading) return <Redirect href="/profile" />;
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
      <PlainPage title="Who Is the Student?" parent="/">
        <Text className="text-lg leading-7">
          We use the grade to pick the right topics and tests.
        </Text>
        <StudentForm
          first={{ name: name?.trim() ?? "", grade: grade ?? undefined }}
          onSaved={goBack}
        />
        <PrivacyLink />
      </PlainPage>
    );
  }
  if (yes.data.state === "asked" && !isChanging) {
    const { id, email: to, needs_code: needsCode } = yes.data;
    const change = () => {
      setEmail(to);
      setIsChanging(true);
    };
    if (!needsCode)
      return (
        <SameAddress id={id} email={to} {...{ onAgreed }} onChange={change} />
      );
    return (
      <PlainPage title="Check the Parent’s Email" parent="/">
        <CodeStep
          // A new code starts with an empty box.
          key={id}
          to={{ email: to }}
          id={id}
          action="Yes, I Give Permission"
          onSend={() => askParent(to)}
          onEnter={enterParentsCode}
          onEntered={onAgreed}
          onNewCode={() => void refresh()}
          onChangeEmail={change}
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{to}</Text>. By entering it, you
            confirm that you’re the parent or guardian and that your student may
            use NumBlitz and its AI math tutor.
          </Text>
          <Text className="leading-6 text-soft">
            Is the parent somewhere else? The email also has a link to say yes
            from their phone.
          </Text>
        </CodeStep>
      </PlainPage>
    );
  }
  return (
    <PlainPage title="A Parent’s Permission" parent="/">
      <Text className="text-lg leading-7">
        A parent has to say yes before we save anything for a student. We’ll
        email {known ? "a code to " : "them a code"}
        {known && <Text className="text-lg font-bold">{known}</Text>}. You only
        do this once.
      </Text>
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
      <View className="gap-3">
        <Button loading={isSending} onPress={() => void send()}>
          Email the Code
        </Button>
        <Button look="outline" onPress={notNow}>
          Not Now, Just Look Around
        </Button>
      </View>
      <PrivacyLink />
    </PlainPage>
  );
}
