import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { messageFor, redeemAccessCode } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { SignInChoices } from "~/components/screens/profile/SignInChoices";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { Pressable, View } from "react-native";

/** Only on the website: Apple's rule 3.1.1. */
export const AccessCode = ({
  opensFirst = false,
  onRedeemed,
}: {
  opensFirst?: boolean;
  onRedeemed: () => Promise<unknown>;
}) => {
  const { session } = useSession();
  const [isOpen, setIsOpen] = useState(opensFirst);
  const [code, setCode] = useState("");
  const redeem = useMutation({
    mutationFn: () => redeemAccessCode(code),
    onSuccess: onRedeemed,
  });
  const submit = () => {
    redeem.mutate();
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
        <Text className="font-semibold underline">Have a Membership Code?</Text>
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
          redeem.reset();
        }}
        onSubmitEditing={submit}
        maxLength={12}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
      />
      <Problem>{messageFor(redeem.error)}</Problem>
      <Button look="outline" loading={redeem.isPending} onPress={submit}>
        Use This Code
      </Button>
    </View>
  );
};
