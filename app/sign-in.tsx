import { useEffect, useState } from "react";
import { messageFor, sendCode } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import AppleSignInButton from "~/components/screens/profile/AppleSignInButton";
import GoogleSignInButton from "~/components/screens/profile/GoogleSignInButton";
import { CodeStep } from "~/components/screens/tournament/CodeStep";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import useSentCode from "~/hooks/use-sent-code";
import { ACCOUNT } from "~/lib/account";
import { pageAfterSignIn } from "~/lib/signIn";
import { looksLikeEmail } from "~/lib/tournament";
import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

/**
 * Signs in, and goes back to the page `to`. The first time, that makes the account. On the website Google
 * leads back to this page, which then goes on by itself.
 */
export default function SignInScreen() {
  const params = useLocalSearchParams<{ to?: string }>();
  const to = pageAfterSignIn(params.to) ?? ACCOUNT;
  const router = useRouter();
  const { session } = useSession();
  const [email, setEmail] = useState("");
  const { sent, setSent, forget } = useSentCode<{ email: string }>("sign-in");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");

  const isSignedIn = !!session;
  useEffect(() => {
    // Back to the page that led here, not to a second one on top of it.
    if (isSignedIn) router.dismissTo(to);
  }, [isSignedIn, router, to]);

  const send = async () => {
    if (!looksLikeEmail(email)) {
      setProblem("Check the email address.");
      return;
    }
    setIsSending(true);
    setProblem("");
    try {
      const to = { email: email.trim() };
      setSent({ ...(await sendCode(to)), to });
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  if (sent) {
    return (
      <PlainPage title="Check Your Email" parent={to}>
        <CodeStep
          to={sent.to}
          id={sent.id}
          action="Sign In"
          // The session then leads back.
          onEntered={forget}
          onNewCode={(id) => {
            setSent({ ...sent, id });
          }}
          onChangeEmail={() => {
            setEmail(sent.to.email);
            setSent(null);
          }}
        >
          <Text className="text-lg leading-7">
            Sent to <Text className="text-lg font-bold">{sent.to.email}</Text>.
          </Text>
        </CodeStep>
      </PlainPage>
    );
  }
  return (
    <PlainPage title="Sign Up or Sign In" parent={to}>
      <Text className="text-lg leading-7">We’ll email you a code.</Text>
      <TextField
        label="Email"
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
      <Button loading={isSending} onPress={() => void send()}>
        Email Me a Code
      </Button>
      <View className="gap-3">
        <GoogleSignInButton />
        <AppleSignInButton />
      </View>
      <PrivacyLink />
    </PlainPage>
  );
}
