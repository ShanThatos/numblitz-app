import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession, useUser } from "~/components/contexts/session";
import { ask, TournamentRefusal } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

/**
 * A parent says yes once, right after the account is made, to everything in NumBlitz (the owner's wish,
 * December 29, 2026). The server side is `parent.ts` of the function `contest`.
 */
export type ParentsYes = {
  /** A new account, which saves nothing until a parent says yes, and is deleted after a week without. */
  waits: boolean;
  /** Someone who said to be 18 or older, and to use the account alone. */
  is_adult?: boolean;
} & (
  | {
      /** Nobody asked a parent yet, or the email got no answer in time. */
      state: "none";
      /** From an older permission. We then ask only there. */
      email: string | null;
    }
  | {
      /** A parent got our email and hasn't answered. */
      state: "asked";
      email: string;
      /** Of the code. */
      id: string;
      /** False where the parent just signed in with that same address. */
      needs_code: boolean;
    }
  | { state: "agreed"; email: string }
);

/** With `isWatching` it asks again every few seconds, for a parent who says yes on their own phone. */
export const useParentsYes = ({ isWatching = false } = {}) => {
  const user = useUser();
  return useQueryFocusRefetch({
    queryKey: ["parents-yes", user?.id],
    queryFn: () => ask<ParentsYes>("/parent"),
    enabled: !!user,
    refetchInterval: ({ state }) =>
      isWatching && state.data?.state === "asked" ? 10_000 : false,
  });
};

/**
 * Whose scores to save. None without an account, and none before a parent agreed: scores then stay on
 * the device. Without an answer from the server it is the account, and the database checks it again.
 */
export const useScoreUser = () => {
  const { session, loading } = useSession();
  const { data, isPending } = useParentsYes();
  return {
    userId: data?.waits ? undefined : session?.user.id,
    /** Signed in, but a parent hasn't said yes. */
    isWaiting: !!session && !!data?.waits,
    loading: loading || (!!session && isPending),
  };
};

/** Emails the parent a code, with a link that does the same on their own phone. */
export const askParent = (email: string, isAdult = false) =>
  ask<{ id: string }>("/parent/ask", { email, is_adult: isAdult });

/** The code is left out where none is needed. */
export const enterParentsCode = (id: string, code?: string) =>
  ask("/parent/enter", { id, code });

const retry = (count: number, error: Error) =>
  count < 2 && !(error instanceof TournamentRefusal);

/** Which account asks, for the link in that email. */
export const useParentsRequest = (token: string) =>
  useQuery({
    queryKey: ["parents-request", token],
    queryFn: () => ask<{ account: string }>(`/parent/allow?token=${token}`),
    retry,
  });

export const allow = (token: string) => ask("/parent/allow", { token });

/** What a parent sees of one student. */
export interface ParentsStudent {
  id: string;
  name: string;
  grade: number | null;
  topics: { done: number; all: number };
  /** The latest few, newest first. */
  tests: { title: string; taken_at: string; score: number }[];
  /** `needs_yes` where the parent agreed only to competitions, long ago. */
  tutor: { is_on: boolean; needs_yes: boolean; has_data: boolean };
  /** Whether we may email about competitions. Null without a student who could compete. */
  mails: boolean | null;
  /** An adult who uses the account alone. */
  is_adult?: boolean;
  /** Only the buyer can end that. */
  pays_apple: boolean;
}

export interface ParentsPage {
  /** When the link stops working. */
  until: string;
  /** All students whose parent has this email address. */
  students: ParentsStudent[];
}

/** An old link gives a refusal with the status 410, and any other link that doesn't work 404. */
export const useParentsPage = (link: string | undefined) =>
  useQuery({
    queryKey: ["parents-page", link],
    queryFn: () => ask<ParentsPage>(`/parent/page?link=${link ?? ""}`),
    enabled: !!link,
    retry,
  });

/** Only ever goes to an address that a parent gave us, and the answer doesn't say if there is one. */
export const sendParentsLink = (to: { link: string } | { email: string }) =>
  ask("/parent/link", to);

export type ParentsChange =
  | { tutor: boolean }
  | { mails: boolean }
  | { clear_tutor: true }
  | { delete_account: true };

export const useParentsChange = (link: string, student: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: ParentsChange) =>
      ask<ParentsPage>("/parent/change", { link, student, ...change }),
    onSuccess: (page) => {
      client.setQueryData(["parents-page", link], page);
    },
  });
};
