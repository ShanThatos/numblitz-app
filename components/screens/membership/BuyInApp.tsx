import { useQueryClient } from "@tanstack/react-query";
import { NotOpenedYet, useBuy, useProduct, useRestore } from "~/api/store";
import { messageFor, TournamentRefusal } from "~/api/tournaments";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { Text } from "~/components/ui/Text";
import { store } from "~/modules/store";
import { Pressable, View } from "react-native";

export const AppPrice = () => {
  const { data: product } = useProduct();
  return product ? (
    <Text className="text-[33px] leading-10 font-bold">
      {product.price}{" "}
      <Text className="text-lg font-medium">a month for one student</Text>
    </Text>
  ) : null;
};

/** Apple shows the price again and asks for a password before it takes any money. */
export const BuyInApp = () => {
  const { data: product, isError, isPending, refetch } = useProduct();
  const buy = useBuy();
  const restore = useRestore();
  if (isPending || isError)
    return <Loading failed={isError} onRetry={() => void refetch()} />;
  if (!product)
    return (
      <Text className="leading-6">
        You can’t join just now. Please try again later.
      </Text>
    );
  const isBusy = buy.isPending || restore.isPending;
  const problem =
    buy.error instanceof NotOpenedYet
      ? "Apple took your payment, but we couldn’t open the membership yet. We’ll try again each time you open the app."
      : buy.error instanceof TournamentRefusal
        ? messageFor(buy.error)
        : buy.error
          ? "The App Store didn’t answer. You weren’t charged. Please try again."
          : restore.error
            ? messageFor(restore.error)
            : restore.data === false
              ? "Apple found no membership for your Apple Account."
              : buy.data === "pending"
                ? "Now a parent has to approve it. The membership opens by itself after that."
                : "";
  return (
    <View className="gap-4">
      <Text className="leading-6">
        Apple charges your Apple Account {product.price} today and every month
        until you cancel. Cancel any time in your iPhone’s settings, at least a
        day before the next charge.
      </Text>
      <Problem>{problem}</Problem>
      <Button
        loading={buy.isPending}
        disabled={isBusy}
        onPress={() => {
          restore.reset();
          buy.mutate();
        }}
      >
        {`Join for ${product.price} a month`}
      </Button>
      <Text className="text-[15px] leading-[21px] text-soft">
        Students, please ask a parent.
        {/* Apple allows it to be said only there. */}
        {product.country === "USA" && " You can also join at numblitz.app."}
      </Text>
      <Pressable
        role="button"
        className="self-start py-1 active:opacity-60"
        disabled={isBusy}
        onPress={() => {
          buy.reset();
          restore.mutate();
        }}
      >
        <Text className="underline font-semibold">
          {restore.isPending ? "Looking…" : "Restore a purchase"}
        </Text>
      </Pressable>
    </View>
  );
};

/** Our server hears from Apple a few seconds after someone cancels. */
const LOOK_AGAIN_MS = [0, 3_000, 10_000];

export const ManageInApp = () => {
  const client = useQueryClient();
  return (
    <Button
      look="outline"
      onPress={() => {
        store
          ?.manage()
          .then(() => {
            for (const wait of LOOK_AGAIN_MS)
              setTimeout(() => {
                void client.invalidateQueries({ queryKey: ["membership"] });
              }, wait);
          })
          .catch(console.warn);
      }}
    >
      Change or cancel
    </Button>
  );
};
