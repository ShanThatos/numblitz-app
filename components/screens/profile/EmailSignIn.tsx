import { ReactNode, useEffect, useState } from "react";
import { messageFor, sendCode } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { CodeStep } from "~/components/screens/tournament/CodeStep";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { looksLikeEmail } from "~/lib/tournament";
import { Href, useRouter } from "expo-router";

/** Signs in with a code from an email. The first time, that makes the account. */
export function EmailSignIn({
  to,
  children,
}: {
  /** The page that led here. */
  to: Href;
  /** Other ways to sign in. */
  children?: ReactNode;
}) {
  const router = useRouter();
  const { session } = useSession();
  const [email, setEmail] = useState("");
  const [codeId, setCodeId] = useState<string>();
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
      setCodeId((await sendCode({ email: email.trim() })).id);
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  if (codeId) {
    return (
      <PlainPage title="Check your email" parent={to}>
        <CodeStep
          to={{ email: email.trim() }}
          id={codeId}
          action="Sign in"
          // The session then leads back.
          onEntered={() => undefined}
          onNewCode={setCodeId}
          onChangeEmail={() => {
            setCodeId(undefined);
          }}
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{email.trim()}</Text>.
          </Text>
        </CodeStep>
      </PlainPage>
    );
  }
  return (
    <PlainPage title="Sign in" parent={to}>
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
        Email me a code
      </Button>
      {children}
      <PrivacyLink />
    </PlainPage>
  );
}
