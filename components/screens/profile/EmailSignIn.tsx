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
import useSentCode from "~/hooks/use-sent-code";
import { looksLikeEmail } from "~/lib/tournament";
import { Href, useRouter } from "expo-router";

/** Signs in with a code from an email. The first time, that makes the account. */
export function EmailSignIn({
  to,
  title = "Continue with email",
  about = "We’ll email you a code to sign in. If you’re new, this also creates your account.",
  children,
}: {
  /** The page that led here. */
  to: Href;
  title?: string;
  about?: string;
  /** Other ways to sign in. */
  children?: ReactNode;
}) {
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
      <PlainPage title="Check your email" parent={to}>
        <CodeStep
          to={sent.to}
          id={sent.id}
          action="Sign in"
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
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{sent.to.email}</Text>.
          </Text>
        </CodeStep>
      </PlainPage>
    );
  }
  return (
    <PlainPage title={title} parent={to}>
      <Text className="text-lg leading-7">{about}</Text>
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
