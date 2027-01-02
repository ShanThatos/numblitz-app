import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession, useUser } from "~/components/contexts/session";
import { ask, TournamentRefusal } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

export type ParentsYes = {
  waits: boolean;
  is_adult?: boolean;
} & (
  | {
      state: "none";
      email: string | null;
    }
  | {
      state: "asked";
      email: string;
      id: string;
      needs_code: boolean;
    }
  | { state: "agreed"; email: string }
);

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

export const useScoreUser = () => {
  const { session, loading } = useSession();
  const { data, isPending } = useParentsYes();
  return {
    userId: data?.waits ? undefined : session?.user.id,
    isWaiting: !!session && !!data?.waits,
    loading: loading || (!!session && isPending),
  };
};

export const askParent = (email: string, isAdult = false) =>
  ask<{ id: string }>("/parent/ask", { email, is_adult: isAdult });

export const enterParentsCode = (id: string, code?: string) =>
  ask("/parent/enter", { id, code });

const retry = (count: number, error: Error) =>
  count < 2 && !(error instanceof TournamentRefusal);

export const useParentsRequest = (token: string) =>
  useQuery({
    queryKey: ["parents-request", token],
    queryFn: () => ask<{ account: string }>(`/parent/allow?token=${token}`),
    retry,
  });

export const allow = (token: string) => ask("/parent/allow", { token });

export interface ParentsStudent {
  id: string;
  name: string;
  grade: number | null;
  topics: { done: number; all: number };
  tests: { title: string; taken_at: string; score: number }[];
  tutor: { is_on: boolean; needs_yes: boolean; has_data: boolean };
  mails: boolean | null;
  is_adult?: boolean;
  pays_apple: boolean;
}

export interface ParentsPage {
  until: string;
  students: ParentsStudent[];
}

export const useParentsPage = (link: string | undefined) =>
  useQuery({
    queryKey: ["parents-page", link],
    queryFn: () => ask<ParentsPage>(`/parent/page?link=${link ?? ""}`),
    enabled: !!link,
    retry,
  });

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
