import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messageFor } from "~/api/tournaments";
import { enterClearCode, forgetTutor, sendClearCode } from "~/api/tutor";
import { useSession } from "~/components/contexts/session";
import { CodeStep } from "~/components/screens/tournament/CodeStep";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import useSentCode from "~/hooks/use-sent-code";
import { Redirect, useRouter } from "expo-router";
import { Platform } from "react-native";
import NotFoundScreen from "../+not-found";

/**
 * Everything or nothing: there is no way to delete a single chat. It takes a code from an email to the
 * parent, so that no student hides chats by clearing them (the owner's wishes, December 2026).
 */
export default function ClearTutorScreen() {
  const { session, loading } = useSession();
  const router = useRouter();
  const client = useQueryClient();
  const { sent, setSent, forget } = useSentCode<{ email: string }>("clear");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  if (Platform.OS !== "web") return <NotFoundScreen />;
  if (loading) return null;
  if (!session) return <Redirect href="/tutor" />;

  const send = async () => {
    setIsSending(true);
    setProblem("");
    try {
      const { id, email } = await sendClearCode();
      setSent({ id, to: { email } });
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  if (sent) {
    return (
      <PlainPage title="Check your email" parent="/tutor">
        <CodeStep
          to={sent.to}
          id={sent.id}
          action="Clear everything"
          onSend={sendClearCode}
          onEnter={enterClearCode}
          onEntered={() => {
            forget();
            forgetTutor(client);
            router.dismissTo("/tutor");
          }}
          onNewCode={(id) => {
            setSent({ ...sent, id });
          }}
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{sent.to.email}</Text>. Entering
            it deletes all tutor chats and photos. You can’t undo this.
          </Text>
        </CodeStep>
      </PlainPage>
    );
  }
  return (
    <PlainPage title="Clear all tutor data?" parent="/tutor">
      <Text className="text-lg leading-7">
        This deletes all chats with the tutor, all photos, and everything else
        it saved from them. You can’t undo this.
      </Text>
      <Text className="text-lg leading-7">
        A parent has to agree. We’ll email a code to the parent who gave
        permission for the tutor.
      </Text>
      <Problem>{problem}</Problem>
      <Button loading={isSending} onPress={() => void send()}>
        Email the code
      </Button>
    </PlainPage>
  );
}
