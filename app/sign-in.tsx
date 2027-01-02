import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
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
import useSentCode, { ToEmail } from "~/hooks/use-sent-code";
import { ACCOUNT } from "~/lib/account";
import { pageAfterSignIn } from "~/lib/signIn";
import { looksLikeEmail } from "~/lib/tournament";
import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

export default function SignInScreen() {
  const params = useLocalSearchParams<{ to?: string }>();
  const to = pageAfterSignIn(params.to) ?? ACCOUNT;
  const router = useRouter();
  const { session } = useSession();
  const [email, setEmail] = useState("");
  const { sent, setSent, forget } = useSentCode("sign-in", ToEmail);
  const [isMistyped, setIsMistyped] = useState(false);
  const send = useMutation({
    mutationFn: sendCode,
    onSuccess: ({ id }, to) => {
      setSent({ id, to });
    },
  });

  const isSignedIn = !!session;
  useEffect(() => {
    if (isSignedIn) router.dismissTo(to);
  }, [isSignedIn, router, to]);

  const submit = () => {
    setIsMistyped(!looksLikeEmail(email));
    if (looksLikeEmail(email)) send.mutate({ email: email.trim() });
  };

  if (sent) {
    return (
      <PlainPage title="Check Your Email" parent={to}>
        <CodeStep
          to={sent.to}
          id={sent.id}
          action="Sign In"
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
          setIsMistyped(false);
          send.reset();
        }}
        onSubmitEditing={submit}
        maxLength={200}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />
      <Problem>
        {isMistyped ? "Check the email address." : messageFor(send.error)}
      </Problem>
      <Button loading={send.isPending} onPress={submit}>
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
