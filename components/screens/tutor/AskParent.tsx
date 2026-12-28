import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messageFor } from "~/api/tournaments";
import { enterTutorCode, sendTutorCode } from "~/api/tutor";
import { CodeStep } from "~/components/screens/tournament/CodeStep";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import useSentCode from "~/hooks/use-sent-code";
import { looksLikeEmail } from "~/lib/tournament";

/**
 * A parent's yes to the tutor, which the law asks for before a child uses it. The yes to competitions
 * doesn't cover it. The code goes to the address of that sign-up, if there was one.
 */
export function AskParent({
  parentEmail,
  name,
}: {
  parentEmail: string | null;
  /** The student's first name. */
  name: string | null;
}) {
  const client = useQueryClient();
  const { sent, setSent, forget } = useSentCode<{ email: string }>("tutor");
  const [email, setEmail] = useState(parentEmail ?? "");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  const who = name ?? "a student";

  const send = async () => {
    if (!looksLikeEmail(email)) {
      setProblem("Check your email address.");
      return;
    }
    setIsSending(true);
    setProblem("");
    try {
      setSent({ ...(await sendTutorCode(email)), to: { email } });
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  if (sent) {
    return (
      <PlainPage title="Check your email" parent="/">
        <CodeStep
          to={sent.to}
          id={sent.id}
          action={`Yes, ${name ?? "my student"} can use the tutor`}
          onSend={() => sendTutorCode(sent.to.email)}
          onEnter={enterTutorCode}
          onEntered={() => {
            forget();
            void client.invalidateQueries({ queryKey: ["tutor"] });
          }}
          onNewCode={(id) => {
            setSent({ ...sent, id });
          }}
          onChangeEmail={
            parentEmail
              ? undefined
              : () => {
                  setSent(null);
                }
          }
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{sent.to.email}</Text>. By
            entering it, you confirm that you’re {name ? `${name}’s` : "the"}{" "}
            parent or guardian.
          </Text>
        </CodeStep>
      </PlainPage>
    );
  }
  return (
    <PlainPage title="A parent’s permission" parent="/">
      <Text className="text-lg leading-7">
        The tutor is an AI, so a parent has to say yes before {who} can use it.
        {parentEmail && (
          <>
            {" "}
            We’ll email a code to{" "}
            <Text className="text-lg font-bold">{parentEmail}</Text>.
          </>
        )}
      </Text>
      <Text className="leading-6 text-soft">
        Messages and photos go to Anthropic, the company that makes the AI. We
        don’t send it a name or email.
      </Text>
      {!parentEmail && (
        <TextField
          label="Parent’s email"
          onChangeText={(text) => {
            setEmail(text.trim());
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
        Email the code
      </Button>
      <PrivacyLink />
    </PlainPage>
  );
}
