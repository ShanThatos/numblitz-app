import { useEffect, useState } from "react";
import { useDeletionEmail } from "~/api/profile";
import { useUser } from "~/components/contexts/session";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { asksApple, deleteAccount, NOT_DELETED } from "~/lib/deleteAccount";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { AppleKeepsCharging } from "./AppleKeepsCharging";

const WAIT_SECONDS = 5;

/**
 * Asks twice, and makes people wait before the second answer counts. Where a parent gave us an email
 * address, it leads to the page that asks for a code from there.
 */
export function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  const [state, setState] = useState<
    "closed" | "asking" | "deleting" | "failed" | "not-confirmed"
  >("closed");
  const user = useUser();
  const router = useRouter();
  const { data: email } = useDeletionEmail();
  const [wait, setWait] = useState(WAIT_SECONDS);

  const isAsking = state === "asking";
  useEffect(() => {
    if (!isAsking) return;
    const interval = setInterval(() => {
      setWait((wait) => Math.max(0, wait - 1));
    }, 1000);
    return () => {
      clearInterval(interval);
    };
  }, [isAsking]);

  const askParent = () => {
    setState("closed");
    router.push("/profile/delete");
  };
  const confirm = async () => {
    setState("deleting");
    const problem = await deleteAccount(user, {
      withoutApple: state !== "asking",
    });
    if (!problem) onDeleted();
    else if (problem === "needs-code") askParent();
    else setState(problem);
  };

  if (state === "closed") {
    return (
      <Pressable
        role="button"
        className="self-center p-3 active:opacity-60"
        onPress={() => {
          // Not known yet: that page finds out.
          if (email !== null) {
            askParent();
            return;
          }
          setWait(WAIT_SECONDS);
          setState("asking");
        }}
      >
        <Text className="text-alert font-medium">Delete Account</Text>
      </Pressable>
    );
  }

  return (
    <View
      role="alert"
      className="gap-3 rounded-[18px] border-2 border-alert bg-card p-4"
    >
      <Text className="text-lg font-bold">Delete Your Account?</Text>
      <Text className="leading-[22px]">
        {state === "failed" || state === "not-confirmed"
          ? NOT_DELETED[state]
          : "This deletes your account and all your scores. You can’t undo this."}
        {state === "asking" &&
          asksApple(user) &&
          " Apple will ask you to confirm."}
      </Text>
      <AppleKeepsCharging />
      <View className="flex-row gap-2.5">
        <Button
          look="outline"
          className="flex-1"
          disabled={state === "deleting"}
          onPress={() => {
            setState("closed");
          }}
        >
          Keep Account
        </Button>
        <Button
          look="danger"
          className="flex-1"
          disabled={state === "deleting" || (isAsking && wait > 0)}
          loading={state === "deleting"}
          onPress={() => void confirm()}
        >
          {isAsking && wait ? `Delete (${wait.toString()})` : "Delete"}
        </Button>
      </View>
    </View>
  );
}
