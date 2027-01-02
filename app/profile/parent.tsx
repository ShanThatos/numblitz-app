import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  enterParentCode,
  finishParentChange,
  sendParentCode,
  useParentEmail,
} from "~/api/profile";
import { messageFor } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { CodeStep } from "~/components/screens/tournament/CodeStep";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import useSentCode from "~/hooks/use-sent-code";
import { ACCOUNT } from "~/lib/account";
import { looksLikeEmail } from "~/lib/tournament";
import { Link, Redirect, useRouter } from "expo-router";
import { View } from "react-native";
import * as z from "zod/mini";

const Change = z.object({
  email: z.string(),
  next: z.string(),
  first: z.optional(z.object({ id: z.string(), code: z.string() })),
});

export default function ParentEmailScreen() {
  const router = useRouter();
  const client = useQueryClient();
  const { session, loading } = useSession();
  const { data: current, isPending, isError, refetch } = useParentEmail();
  const { sent, setSent, forget } = useSentCode("parent", Change);
  const [email, setEmail] = useState("");
  const [isMistyped, setIsMistyped] = useState(false);
  const send = useMutation({
    mutationFn: sendParentCode,
    onSuccess: ({ id, email }, next) => {
      setSent({ id, to: { email, next } });
    },
  });

  if (!session && !loading) return <Redirect href={ACCOUNT} />;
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
  if (!current) return <Redirect href={ACCOUNT} />;

  const submit = () => {
    const next = email.trim();
    setIsMistyped(!looksLikeEmail(next));
    if (looksLikeEmail(next)) send.mutate(next);
  };

  if (sent) {
    const { email, next, first } = sent.to;
    return (
      <PlainPage
        title={first ? "Now Check the New Email" : "Check the Current Email"}
        parent={ACCOUNT}
      >
        <CodeStep
          key={first ? "new" : "current"}
          to={{ email: first ? next : email }}
          id={sent.id}
          action={first ? "Change Email" : "Continue"}
          onSend={() =>
            first
              ? enterParentCode(first.id, first.code, next)
              : sendParentCode(next)
          }
          onEnter={async (id, code) => {
            if (first) {
              await finishParentChange(id, code);
              forget();
              await client.invalidateQueries({ queryKey: ["parent-email"] });
              void client.invalidateQueries({ queryKey: ["tutor"] });
              router.dismissTo(ACCOUNT);
            } else {
              const { id: nextId } = await enterParentCode(id, code, next);
              setSent({ id: nextId, to: { ...sent.to, first: { id, code } } });
            }
            return null;
          }}
          onEntered={() => undefined}
          onNewCode={(id) => {
            setSent({ ...sent, id });
          }}
          onChangeEmail={() => {
            setEmail(next);
            setSent(null);
          }}
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{first ? next : email}</Text>.
            {!first && " After it, we’ll send one to the new address."}
          </Text>
        </CodeStep>
      </PlainPage>
    );
  }
  return (
    <PlainPage title="Change Parent’s Email" parent={ACCOUNT}>
      <Text className="text-lg leading-7">
        We’ll first email a code to{" "}
        <Text className="text-lg font-bold">{current}</Text>. Can’t open that
        email anymore?{" "}
        <Link href="/support">
          <Text className="text-lg leading-7 underline">Contact us</Text>
        </Link>
        .
      </Text>
      <TextField
        label="New Email"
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
        Email the Code
      </Button>
    </PlainPage>
  );
}
