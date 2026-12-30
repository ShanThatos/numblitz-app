import { useState } from "react";
import {
  enterDeleteCode,
  sendDeleteCode,
  useDeletionEmail,
} from "~/api/profile";
import { messageFor } from "~/api/tournaments";
import { useSession, useUser } from "~/components/contexts/session";
import { AppleKeepsCharging } from "~/components/screens/profile/AppleKeepsCharging";
import { CodeStep } from "~/components/screens/tournament/CodeStep";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import useSentCode from "~/hooks/use-sent-code";
import { ACCOUNT } from "~/lib/account";
import {
  asksApple,
  deleteAccount,
  NOT_DELETED,
  NotDeleted,
} from "~/lib/deleteAccount";
import { Link, Redirect, useRouter } from "expo-router";
import { View } from "react-native";

/**
 * Deletes an account whose parent gave us an email address. The code from there keeps a student from doing
 * it alone (the owner's wish, December 2026). Other accounts use `DeleteAccount` on the account page.
 */
export default function DeleteAccountScreen() {
  const router = useRouter();
  const user = useUser();
  const { session, loading } = useSession();
  const { data: email, isPending, isError, refetch } = useDeletionEmail();
  const { sent, setSent, forget } = useSentCode<{ email: string }>("delete");
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState("");
  /** After the code was right. */
  const [result, setResult] = useState<NotDeleted>();

  // Also right after deleting.
  if (!session && !loading) return <Redirect href="/" />;
  if (isPending || isError) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          parent={ACCOUNT}
          failed={isError}
          onRetry={() => void refetch()}
        />
      </View>
    );
  }
  if (!email) return <Redirect href={ACCOUNT} />;

  const send = async () => {
    setIsBusy(true);
    setProblem("");
    try {
      const { id, email } = await sendDeleteCode();
      setSent({ id, to: { email } });
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsBusy(false);
  };

  const finish = async (withoutApple: boolean) => {
    setIsBusy(true);
    const problem = await deleteAccount(user, { withoutApple });
    setIsBusy(false);
    if (!problem) {
      router.dismissTo("/");
    } else if (problem === "needs-code") {
      setResult(undefined);
      setSent(null);
      setProblem(NOT_DELETED[problem]);
    } else setResult(problem);
  };

  if (result) {
    return (
      <PlainPage title="Not Deleted Yet" parent={ACCOUNT}>
        <Text className="text-lg leading-7">{NOT_DELETED[result]}</Text>
        <View className="gap-3">
          <Button
            look="danger"
            loading={isBusy}
            onPress={() => void finish(result === "not-confirmed")}
          >
            Delete Account
          </Button>
          <Button
            look="outline"
            disabled={isBusy}
            onPress={() => {
              router.dismissTo(ACCOUNT);
            }}
          >
            Keep Account
          </Button>
        </View>
      </PlainPage>
    );
  }
  if (sent) {
    return (
      <PlainPage title="Check the Parent’s Email" parent={ACCOUNT}>
        <CodeStep
          to={sent.to}
          id={sent.id}
          action="Delete Account"
          onSend={sendDeleteCode}
          onEnter={async (id, code) => {
            await enterDeleteCode(id, code);
            forget();
            await finish(false);
            return null;
          }}
          onEntered={() => undefined}
          onNewCode={(id) => {
            setSent({ ...sent, id });
          }}
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{sent.to.email}</Text>. Entering
            it deletes the account and everything in it. You can’t undo this.
            {asksApple(user) && " Apple will ask you to confirm."}
          </Text>
        </CodeStep>
      </PlainPage>
    );
  }
  return (
    <PlainPage title="Delete Account?" parent={ACCOUNT}>
      <Text className="text-lg leading-7">
        This deletes the account and everything in it, such as scores and tests.
        You can’t undo this.
      </Text>
      <Text className="text-lg leading-7">
        A parent has to agree. We’ll email a code to{" "}
        <Text className="text-lg font-bold">{email}</Text>. Can’t open that
        email anymore?{" "}
        <Link href="/support">
          <Text className="text-lg leading-7 underline">Contact us</Text>
        </Link>
        .
      </Text>
      <AppleKeepsCharging />
      <Problem>{problem}</Problem>
      <Button loading={isBusy} onPress={() => void send()}>
        Email the Code
      </Button>
    </PlainPage>
  );
}
