import { useState } from "react";
import { messageFor, redeemAccessCode } from "~/api/tournaments";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { TextField } from "~/components/ui/TextField";
import { View } from "react-native";

/** For those who got a code from us, and so don't pay. Only on the website: Apple's rule 3.1.1. */
export const AccessCode = ({
  opensFirst = false,
  onRedeemed,
}: {
  /** Where paying comes first, the box waits behind a button. */
  opensFirst?: boolean;
  onRedeemed: () => Promise<unknown>;
}) => {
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
      <Button
        look="outline"
        onPress={() => {
          setIsOpen(true);
        }}
      >
        I have a membership code
      </Button>
    );
  }
  return (
    <View className="gap-3">
      <TextField
        label="Membership code"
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
      <Button
        look={opensFirst ? "strong" : "outline"}
        loading={isSending}
        onPress={() => void send()}
      >
        Use this code
      </Button>
    </View>
  );
};
