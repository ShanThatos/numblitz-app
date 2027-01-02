import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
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
import useSentCode, { ToEmail } from "~/hooks/use-sent-code";
import { ACCOUNT } from "~/lib/account";
import {
  asksApple,
  deleteAccount,
  NOT_DELETED,
  NotDeleted,
} from "~/lib/deleteAccount";
import { Link, Redirect, useRouter } from "expo-router";
import { View } from "react-native";

export default function DeleteAccountScreen() {
  const router = useRouter();
  const user = useUser();
  const { session, loading } = useSession();
  const { data: email, isPending, isError, refetch } = useDeletionEmail();
  const { sent, setSent, forget } = useSentCode("delete", ToEmail);
  const [result, setResult] = useState<NotDeleted>();
  const send = useMutation({
    mutationFn: sendDeleteCode,
    onSuccess: ({ id, email }) => {
      setSent({ id, to: { email } });
    },
  });
  const remove = useMutation({
    mutationFn: (withoutApple: boolean) =>
      deleteAccount(user, { withoutApple }),
    onSuccess: (problem) => {
      if (!problem) router.dismissTo("/");
      else if (problem === "needs-code") setSent(null);
      setResult(problem === "needs-code" ? undefined : (problem ?? undefined));
    },
  });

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

  if (result) {
    return (
      <PlainPage title="Not Deleted Yet" parent={ACCOUNT}>
        <Text className="text-lg leading-7">{NOT_DELETED[result]}</Text>
        <View className="gap-3">
          <Button
            look="danger"
            loading={remove.isPending}
            onPress={() => {
              remove.mutate(result === "not-confirmed");
            }}
          >
            Delete Account
          </Button>
          <Button
            look="outline"
            disabled={remove.isPending}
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
            await remove.mutateAsync(false);
            return null;
          }}
          onEntered={() => undefined}
          onNewCode={(id) => {
            setSent({ ...sent, id });
          }}
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="font-bold text-lg">{sent.to.email}</Text>. Entering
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
        <Text className="font-bold text-lg">{email}</Text>. Can’t open that
        email anymore?{" "}
        <Link href="/support">
          <Text className="text-lg leading-7 underline">Contact us</Text>
        </Link>
        .
      </Text>
      <AppleKeepsCharging />
      <Problem>
        {remove.data === "needs-code"
          ? NOT_DELETED[remove.data]
          : messageFor(send.error)}
      </Problem>
      <Button
        loading={send.isPending}
        onPress={() => {
          remove.reset();
          send.mutate();
        }}
      >
        Email the Code
      </Button>
    </PlainPage>
  );
}
