import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession, useUser } from "~/components/contexts/session";
import { store } from "~/modules/store";
import { Platform } from "react-native";
import { askMembership, TournamentRefusal } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

export interface Membership {
  /** Whether this person may see how to pay. Codes work without it. */
  is_on: boolean;
  /** Whether they may give others free access. */
  is_owner: boolean;
  prints_locked: boolean;
  can_pay: boolean;
  /** Whether the iPhone app may sell it. */
  can_buy: boolean;
  /** Only test cards work, and no money moves. */
  is_test: boolean;
  /** When free access ends. Null without free access. */
  free_until: string | null;
  /** Null for those who don't pay. */
  payment: {
    /** Whoever takes the money is also the only one who can stop it. */
    by: "stripe" | "apple";
    /** The last payment didn't go through. */
    failed: boolean;
    paid_until: string | null;
    renews_at: string;
    /** Set once it is canceled. */
    ends_at: string | null;
  } | null;
}

/** After Stripe's pages, `cameBack` makes the server ask Stripe what happened there. */
export const useMembership = ({ cameBack = false, enabled = true } = {}) => {
  const { loading } = useSession();
  const user = useUser()?.id;
  return useQueryFocusRefetch({
    queryKey: ["membership", user, cameBack],
    queryFn: () =>
      cameBack && user
        ? askMembership<Membership>("/check", {})
        : askMembership<Membership>(""),
    enabled: enabled && !loading,
    // `askMembership` tries again by itself.
    retry: false,
  });
};

/** Whether we may speak of joining here. An iPhone app may only if it sells the membership itself. */
export const useMaySell = () => {
  const isWeb = Platform.OS === "web";
  const { data } = useMembership({ enabled: !isWeb });
  return isWeb || (!!store && !!data?.can_buy);
};

/** Opens a page of Stripe's, where families pay, change the card or cancel. */
export const openStripe = async (
  page: "/checkout" | "/manage",
  body: { plan: "month"; terms: string } | { cancel: boolean },
) => {
  const { url } = await askMembership<{ url: string }>(page, body);
  window.location.assign(url);
};

interface Given {
  gifts: { email: string; free_until: string }[];
  codes: {
    code: string;
    note: string;
    free_until: string;
    places: number;
    used: number;
  }[];
}

/** For the owner: who has the membership for free. */
export const useGiven = () => {
  const user = useUser()?.id;
  return useQuery({
    queryKey: ["given", user],
    queryFn: () => askMembership<Given>("/given"),
    enabled: !!user,
    retry: (count, error) => count < 2 && !(error instanceof TournamentRefusal),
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
      askMembership<Given>(path, body),
    onSuccess: (given) => {
      client.setQueryData(["given", user], given);
    },
  });
};
