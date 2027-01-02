import { ReactNode, useEffect, useState } from "react";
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
  const [busy, setBusy] = useState<"entering" | "sending">();
  const [result, setResult] = useState("");

  // When a whole class signs in from one connection, some have to wait.
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    if (busy !== "entering") return;
    const timer = setTimeout(() => {
      setIsSlow(true);
    }, 5000);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [busy]);

  const run = async (what: typeof busy, work: () => Promise<void>) => {
    setBusy(what);
    setResult("");
    try {
      await work();
    } catch (error) {
      setResult(messageFor(error));
    }
    setBusy(undefined);
  };
  const enter = () => {
    if (busy) return;
    if (code.length < 6) {
      setResult("Type all 6 digits of the code.");
      return;
    }
    void run("entering", async () => {
      await onEnter(id, code);
      onEntered();
    });
  };

  return (
    <>
      {children}
      <TextField
        label="Code"
        autoFocus
        onChangeText={(text) => {
          setCode(text.replace(/\D/g, ""));
          setResult("");
        }}
        onSubmitEditing={enter}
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
        <Button loading={busy === "entering"} onPress={enter}>
          {action}
        </Button>
        <Button
          look="outline"
          loading={busy === "sending"}
          onPress={() =>
            void run("sending", async () => {
              onNewCode((await onSend()).id);
              setResult(
                "We sent a new code. The old one no longer works here.",
              );
            })
          }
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
