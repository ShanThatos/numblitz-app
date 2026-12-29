import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { ask, TournamentRefusal } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

/**
 * A parent says yes once, right after the account is made, to everything in NumBlitz (the owner's wish,
 * December 29, 2026). The server side is `parent.ts` of the function `contest`.
 */
export type ParentsYes =
  /** Nobody asked a parent yet, or the email got no answer in time. */
  | { state: "none" }
  /** A parent got our email and hasn't answered. */
  | { state: "asked"; email: string }
  | { state: "agreed"; email: string };

export const useParentsYes = () => {
  const user = useUser();
  return useQueryFocusRefetch({
    queryKey: ["parents-yes", user?.id],
    queryFn: () => ask<ParentsYes>("/parent"),
    enabled: !!user,
  });
};

/** Emails the parent a code, with a link that does the same on their own phone. */
export const askParent = (email: string) =>
  ask<{ id: string }>("/parent/ask", { email });

export const enterParentsCode = async (id: string, code: string) => {
  await ask("/parent/enter", { id, code });
  return null;
};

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
  grade: number;
  topics: { done: number; all: number };
  /** The latest few, newest first. */
  tests: { title: string; taken_at: string; score: number }[];
  tutor: { is_on: boolean; has_data: boolean };
  /** Whether we may email about competitions. */
  mails: boolean;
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
