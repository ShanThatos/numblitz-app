import { ReactNode, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { enterCode, messageFor, sendCode } from "~/api/tournaments";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { useBusy } from "~/lib/busy";
import { View } from "react-native";
import { Problem } from "./Problem";

interface CodeStepProps {
  /** Whom the code was sent to. */
  to: { email: string };
  /** Of the code. */
  id: string;
  /** What the button says. */
  action: string;
  onEntered: () => void;
  onNewCode: (id: string) => void;
  /** Without it the code can go to no other address. */
  onChangeEmail?: () => void;
  changeAction?: string;
  /** Sends another code. Without these two it is a code that signs in. */
  onSend?: () => Promise<{ id: string }>;
  onEnter?: (id: string, code: string) => Promise<unknown>;
  children: ReactNode;
}

/** Asks for the code from the email. */
export const CodeStep = ({
  to,
  id,
  action,
  onEntered,
  onNewCode,
  onChangeEmail,
  changeAction = "Use a Different Email",
  onSend = () => sendCode(to),
  onEnter = enterCode,
  children,
}: CodeStepProps) => {
  // They come back from their email with the code.
  useBusy();
  const [code, setCode] = useState("");
  const [isShort, setIsShort] = useState(false);
  const enter = useMutation({
    mutationFn: () => onEnter(id, code),
    onSuccess: onEntered,
  });
  const resend = useMutation({
    mutationFn: onSend,
    onSuccess: ({ id }) => {
      onNewCode(id);
    },
  });
  const forgetResult = () => {
    setIsShort(false);
    enter.reset();
    resend.reset();
  };
  const submit = () => {
    if (enter.isPending || resend.isPending) return;
    forgetResult();
    setIsShort(code.length < 6);
    if (code.length >= 6) enter.mutate();
  };
  const result = isShort
    ? "Type all 6 digits of the code."
    : resend.isSuccess
      ? "We sent a new code. The old one no longer works here."
      : messageFor(enter.error ?? resend.error);

  // When a whole class signs in from one connection, some have to wait.
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    if (!enter.isPending) return;
    const timer = setTimeout(() => {
      setIsSlow(true);
    }, 5000);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [enter.isPending]);

  return (
    <>
      {children}
      <TextField
        label="Code"
        autoFocus
        onChangeText={(text) => {
          setCode(text.replace(/\D/g, ""));
          forgetResult();
        }}
        onSubmitEditing={submit}
        // Room for a space in the middle.
        maxLength={8}
        keyboardType="number-pad"
        inputMode="numeric"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
      />
      <Problem>{result}</Problem>
      {isSlow && (
        <Text accessibilityLiveRegion="polite">
          This can take a few minutes when many people sign in from the same
          place. Keep this page open. It will finish on its own.
        </Text>
      )}
      <View className="gap-3">
        <Button loading={enter.isPending} onPress={submit}>
          {action}
        </Button>
        <Button
          look="outline"
          loading={resend.isPending}
          onPress={() => {
            forgetResult();
            resend.mutate();
          }}
        >
          Send a New Code
        </Button>
        {onChangeEmail && (
          <Button look="outline" onPress={onChangeEmail}>
            {changeAction}
          </Button>
        )}
      </View>
    </>
  );
};
