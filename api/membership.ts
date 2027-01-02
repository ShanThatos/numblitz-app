import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession, useUser } from "~/components/contexts/session";
import { store } from "~/modules/store";
import { Platform } from "react-native";
import * as z from "zod/mini";
import { askMembership } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

const Membership = z.object({
  is_on: z.boolean(),
  is_owner: z.boolean(),
  prints_locked: z.boolean(),
  can_pay: z.boolean(),
  can_buy: z.boolean(),
  is_test: z.boolean(),
  free_until: z.nullable(z.string()),
  payment: z.nullable(
    z.object({
      by: z.enum(["stripe", "apple"]),
      failed: z.boolean(),
      paid_until: z.nullable(z.string()),
      renews_at: z.string(),
      ends_at: z.nullable(z.string()),
    }),
  ),
});
export type Membership = z.infer<typeof Membership>;

/** After Stripe's pages, `cameBack` makes the server ask Stripe what happened there. */
export const useMembership = ({ cameBack = false, enabled = true } = {}) => {
  const { loading } = useSession();
  const user = useUser()?.id;
  return useQueryFocusRefetch({
    queryKey: ["membership", user, cameBack],
    queryFn: () =>
      cameBack && user
        ? askMembership("/check", Membership, {})
        : askMembership("", Membership),
    enabled: enabled && !loading,
  });
};

export const useMaySell = () => {
  const isWeb = Platform.OS === "web";
  const { data } = useMembership({ enabled: !isWeb });
  return isWeb || (!!store && !!data?.can_buy);
};

export const openStripe = async (
  page: "/checkout" | "/manage",
  body: { plan: "month"; terms: string } | { cancel: boolean },
) => {
  const { url } = await askMembership(
    page,
    z.object({ url: z.string() }),
    body,
  );
  window.location.assign(url);
};

const Given = z.object({
  gifts: z.array(z.object({ email: z.string(), free_until: z.string() })),
  codes: z.array(
    z.object({
      code: z.string(),
      note: z.string(),
      free_until: z.string(),
      places: z.number(),
      used: z.number(),
    }),
  ),
});

export const useGiven = () => {
  const user = useUser()?.id;
  return useQuery({
    queryKey: ["given", user],
    queryFn: () => askMembership("/given", Given),
    enabled: !!user,
  });
};

export type NewGift =
  | { email: string; months: number }
  | { note: string; places: number; months: number };

export const useChangeGiven = () => {
  const user = useUser()?.id;
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      path,
      body,
    }:
      | { path: "/give"; body: NewGift }
      | { path: "/stop"; body: { email: string } | { code: string } }) =>
      askMembership(path, Given, body),
    onSuccess: (given) => {
      client.setQueryData(["given", user], given);
    },
  });
};
