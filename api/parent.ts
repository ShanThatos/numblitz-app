import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession, useUser } from "~/components/contexts/session";
import * as z from "zod/mini";
import { ask, tell } from "./tournaments";
import { useQueryFocusRefetch } from "./utils";

const account = { waits: z.boolean(), is_adult: z.optional(z.boolean()) };
const ParentsYes = z.discriminatedUnion("state", [
  z.object({
    state: z.literal("none"),
    email: z.nullable(z.string()),
    ...account,
  }),
  z.object({
    state: z.literal("asked"),
    email: z.string(),
    id: z.string(),
    needs_code: z.boolean(),
    ...account,
  }),
  z.object({
    state: z.literal("agreed"),
    email: z.string(),
    ...account,
  }),
]);
export type ParentsYes = z.infer<typeof ParentsYes>;

export const useParentsYes = ({ isWatching = false } = {}) => {
  const user = useUser();
  return useQueryFocusRefetch({
    queryKey: ["parents-yes", user?.id],
    queryFn: () => ask("/parent", ParentsYes),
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
  ask("/parent/ask", z.object({ id: z.string() }), {
    email,
    is_adult: isAdult,
  });

export const enterParentsCode = (id: string, code?: string) =>
  tell("/parent/enter", { id, code });

export const useParentsRequest = (token: string) =>
  useQuery({
    queryKey: ["parents-request", token],
    queryFn: () =>
      ask(`/parent/allow?token=${token}`, z.object({ account: z.string() })),
  });

export const allow = (token: string) => tell("/parent/allow", { token });

const ParentsStudent = z.object({
  id: z.string(),
  name: z.string(),
  grade: z.nullable(z.number()),
  topics: z.object({ done: z.number(), all: z.number() }),
  tests: z.array(
    z.object({ title: z.string(), taken_at: z.string(), score: z.number() }),
  ),
  tutor: z.object({
    is_on: z.boolean(),
    needs_yes: z.boolean(),
    has_data: z.boolean(),
  }),
  mails: z.nullable(z.boolean()),
  is_adult: z.optional(z.boolean()),
  pays_apple: z.boolean(),
});
export type ParentsStudent = z.infer<typeof ParentsStudent>;

const ParentsPage = z.object({
  until: z.string(),
  students: z.array(ParentsStudent),
});
export type ParentsPage = z.infer<typeof ParentsPage>;

export const useParentsPage = (link: string | undefined) =>
  useQuery({
    queryKey: ["parents-page", link],
    queryFn: () => ask(`/parent/page?link=${link ?? ""}`, ParentsPage),
    enabled: !!link,
  });

export const sendParentsLink = (to: { link: string } | { email: string }) =>
  tell("/parent/link", to);

export type ParentsChange =
  | { tutor: boolean }
  | { mails: boolean }
  | { clear_tutor: true }
  | { delete_account: true };

export const useParentsChange = (link: string, student: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: ParentsChange) =>
      ask("/parent/change", ParentsPage, { link, student, ...change }),
    onSuccess: (page) => {
      client.setQueryData(["parents-page", link], page);
    },
  });
};
