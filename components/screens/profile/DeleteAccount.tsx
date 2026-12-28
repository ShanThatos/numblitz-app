import { useEffect, useState } from "react";
import { useMembership } from "~/api/membership";
import { useUser } from "~/components/contexts/session";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { disconnectApple, usesApple } from "~/lib/apple";
import { supabase } from "~/lib/clients";
import { Platform, Pressable, View } from "react-native";

const WAIT_SECONDS = 5;

/** Asks twice, and makes people wait before the second answer counts. */
export function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  const [state, setState] = useState<
    "closed" | "asking" | "deleting" | "failed" | "not-confirmed"
  >("closed");
  const user = useUser();
  const asksApple = Platform.OS === "ios" && usesApple(user);
  const payment = useMembership().data?.payment;
  const paysApple = payment?.by === "apple" && !payment.ends_at;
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

  const deleteAccount = async () => {
    setState("deleting");
    // Someone who can't or won't confirm with Apple can still delete.
    if (
      asksApple &&
      state === "asking" &&
      (await disconnectApple()) === "canceled"
    ) {
      setState("not-confirmed");
      return;
    }
    const { error } = await supabase.rpc("delete_user");
    if (error) {
      console.error(error);
      setState("failed");
      return;
    }
    await supabase.auth.signOut({ scope: "local" });
    onDeleted();
  };

  if (state === "closed") {
    return (
      <Pressable
        role="button"
        className="self-center p-3 active:opacity-60"
        onPress={() => {
          setWait(WAIT_SECONDS);
          setState("asking");
        }}
      >
        <Text className="text-alert font-medium">Delete account</Text>
      </Pressable>
    );
  }

  return (
    <View
      role="alert"
      className="gap-3 rounded-[18px] border-2 border-alert bg-card p-4"
    >
      <Text className="text-lg font-bold">Delete your account?</Text>
      <Text className="leading-[22px]">
        {state === "failed"
          ? "It was not deleted. Check your internet connection and try again."
          : state === "not-confirmed"
            ? "Nothing was deleted. You can still delete your account without Apple, but Apple will keep NumBlitz in your list of apps."
            : "This deletes your account and all your scores. You can’t undo this."}
        {state === "asking" && asksApple && " Apple will ask you to confirm."}
      </Text>
      {/* We can't end it, only the buyer can. */}
      {paysApple && (
        <Text className="leading-[22px] font-semibold">
          Apple keeps charging you for the membership until you cancel it. In
          your iPhone’s settings, tap your name, then Subscriptions.
        </Text>
      )}
      <View className="flex-row gap-2.5">
        <Button
          look="outline"
          className="flex-1"
          disabled={state === "deleting"}
          onPress={() => {
            setState("closed");
          }}
        >
          Keep account
        </Button>
        <Button
          look="danger"
          className="flex-1"
          disabled={state === "deleting" || (isAsking && wait > 0)}
          loading={state === "deleting"}
          onPress={() => void deleteAccount()}
        >
          {isAsking && wait ? `Delete (${wait.toString()})` : "Delete"}
        </Button>
      </View>
    </View>
  );
}
