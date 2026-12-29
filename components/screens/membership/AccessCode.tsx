import { useState } from "react";
import { messageFor, redeemAccessCode } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { SignInChoices } from "~/components/screens/profile/SignInChoices";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { Pressable, View } from "react-native";

/** For those who got a code from us, and so don't pay. Only on the website: Apple's rule 3.1.1. */
export const AccessCode = ({
  opensFirst = false,
  onRedeemed,
}: {
  /** The box usually waits behind a link, because most people pay. */
  opensFirst?: boolean;
  onRedeemed: () => Promise<unknown>;
}) => {
  const { session } = useSession();
  const [isOpen, setIsOpen] = useState(opensFirst);
  const [code, setCode] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  const send = async () => {
    setIsSending(true);
    setProblem("");
    try {
      await redeemAccessCode(code);
      await onRedeemed();
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  if (!isOpen) {
    return (
      <Pressable
        role="button"
        className="self-start py-1 active:opacity-60"
        onPress={() => {
          setIsOpen(true);
        }}
      >
        <Text className="underline font-semibold">Have a membership code?</Text>
      </Pressable>
    );
  }
  if (!session) {
    return (
      <View className="gap-3">
        <Text className="leading-6">
          To use a membership code, sign in to the student’s account.
        </Text>
        <SignInChoices to="/membership" />
      </View>
    );
  }
  return (
    <View className="gap-3">
      <TextField
        label="Membership Code"
        autoFocus={!opensFirst}
        onChangeText={(text) => {
          setCode(text);
          setProblem("");
        }}
        onSubmitEditing={() => void send()}
        maxLength={12}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
      />
      <Problem>{problem}</Problem>
      <Button look="outline" loading={isSending} onPress={() => void send()}>
        Use This Code
      </Button>
    </View>
  );
};
