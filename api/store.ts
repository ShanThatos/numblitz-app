import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { store } from "~/modules/store";
import { AppState } from "react-native";
import { askMembership, TournamentRefusal } from "./tournaments";

import type { QueryClient } from "@tanstack/react-query";

/** The number that App Store Connect and the server know it by. */
const PRODUCT = "com.shanthatos.numblitz.membership.month";

/** The payment is safe with Apple. We ask again each time the app opens. */
export class NotOpenedYet extends Error {
  readonly isPaid = true;
}

const claiming = new Map<string, Promise<void>>();

/** Tells our server about a purchase, once at a time. It asks Apple itself. */
const claim = (client: QueryClient, transaction: string) => {
  const current =
    claiming.get(transaction) ??
    tellServer(client, transaction).finally(() => {
      claiming.delete(transaction);
    });
  claiming.set(transaction, current);
  return current;
};

const tellServer = async (client: QueryClient, transaction: string) => {
  try {
    await askMembership("/apple", { transaction });
  } catch (error) {
    // It belongs to another account, which has it already.
    if (error instanceof TournamentRefusal && error.status === 409)
      await store?.finish(transaction);
    throw error;
  }
  await store?.finish(transaction);
  await client.invalidateQueries();
};

/** Takes in what was bought without us noticing, such as when a parent said yes later. */
export const useLatePurchases = () => {
  const user = useUser()?.id;
  const client = useQueryClient();
  useEffect(() => {
    if (!store || !user) return;
    const take = (transaction: string) => {
      claim(client, transaction).catch(console.warn);
    };
    const takeAll = () => {
      store
        ?.getUnfinished()
        .then((all) => {
          all.forEach(take);
        })
        .catch(console.warn);
    };
    const purchases = store.addListener("onPurchase", ({ transaction }) => {
      take(transaction);
    });
    // Apple doesn't always tell an app that was in the background.
    const returns = AppState.addEventListener("change", (state) => {
      if (state === "active") takeAll();
    });
    takeAll();
    return () => {
      purchases.remove();
      returns.remove();
    };
  }, [user, client]);
};

/** The price in the buyer's own money. */
export const useProduct = () =>
  useQuery({
    queryKey: ["store-product"],
    queryFn: () => store?.getProduct(PRODUCT) ?? null,
    enabled: !!store,
  });

export const useBuy = () => {
  const user = useUser()?.id;
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!store || !user) throw new Error("Nothing is sold here");
      const sale = await store.buy(PRODUCT, user);
      if (sale.state === "bought")
        await claim(client, sale.transaction).catch((error: unknown) => {
          console.warn(error);
          throw error instanceof TournamentRefusal && error.status === 409
            ? error
            : new NotOpenedYet();
        });
      return sale.state;
    },
  });
};

/** For a new iPhone, or after the app was deleted. True if there was a membership, null if they changed their mind. */
export const useRestore = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const all = await store?.restore();
      if (!all) return null;
      for (const transaction of all) await claim(client, transaction);
      return all.length > 0;
    },
  });
};
