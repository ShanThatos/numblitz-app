import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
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
import useSentCode from "~/hooks/use-sent-code";
import { looksLikeEmail } from "~/lib/tournament";
import { Redirect } from "expo-router";
import { View } from "react-native";

/**
 * Opens by itself after the first sign-in. The law lets us save nothing about a child before the yes but
 * what it takes to ask for it, so the name and grade come last.
 */
export default function AskParentScreen() {
  const goBack = useGoBack("/");
  const client = useQueryClient();
  const { session, loading } = useSession();
  const profile = useProfile();
  const yes = useParentsYes();
  const { sent, setSent, forget } = useSentCode<{ email: string }>("parent");
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");

  const send = async () => {
    if (!looksLikeEmail(email)) {
      setProblem("Check the email address.");
      return;
    }
    setIsSending(true);
    setProblem("");
    try {
      const to = { email: email.trim() };
      setSent({ ...(await askParent(to.email)), to });
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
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
  if (sent) {
    return (
      <PlainPage title="Check the Parent’s Email" parent="/">
        <CodeStep
          to={sent.to}
          id={sent.id}
          action="Yes, I Give Permission"
          onSend={() => askParent(sent.to.email)}
          onEnter={enterParentsCode}
          onEntered={() => {
            forget();
            void client.invalidateQueries({ queryKey: ["parents-yes"] });
          }}
          onNewCode={(id) => {
            setSent({ ...sent, id });
          }}
          onChangeEmail={() => {
            setEmail(sent.to.email);
            setSent(null);
          }}
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{sent.to.email}</Text>. By
            entering it, you confirm that you’re the parent or guardian and that
            your student may use NumBlitz and its AI math tutor.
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
        email them a code. You only do this once.
      </Text>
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
      <Problem>{problem}</Problem>
      <View className="gap-3">
        <Button loading={isSending} onPress={() => void send()}>
          Email the Code
        </Button>
        <Button look="outline" onPress={goBack}>
          Not Now, Just Look Around
        </Button>
      </View>
      <PrivacyLink />
    </PlainPage>
  );
}
