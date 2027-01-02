import { queryOptions } from "@tanstack/react-query";
import { supabase } from "~/lib/clients";
import { queryClient } from "~/lib/queryClient";
import { Topics } from "~/lib/topicSearch";
import { TRICK, TRICK_FAMILY, TRICK_SUMMARY } from "~/lib/trickColumns";
import { Lesson } from "~/lib/trickPage";
import { useQueryFocusRefetch } from "./utils";

export type Typing = "left-to-right" | "right-to-left" | "two-parts";

export interface TrickSummary {
  id: number;
  name: string;
  category_name: string;
  title: string;
  family: string;
  example: string;
  elementary: "main" | null;
  inside: string | null;
  section: string | null;
  short: string | null;
  for_members: boolean;
}

export type TopicLink = Pick<TrickSummary, "name" | "category_name" | "title">;

export interface Trick extends TrickSummary {
  typing: Record<string, Typing | undefined>;
  timed: boolean;
  lesson: Lesson;
  searched: string | null;
  related: TopicLink[] | null;
  builds_on: (TopicLink & { section: string | null })[] | null;
  drawer: { title: string; tab: LearnTab };
}

export type LearnTab = "mental" | "concepts" | "problems";

export interface TrickFamily {
  name: string;
  tab: LearnTab;
  display_name: string;
  about: string;
  elementary_about: string | null;
}

// React Query tries again already. Both together kept people waiting for half a minute.
const STALE_MS = 5 * 60_000;

export const useTricks = () =>
  useQueryFocusRefetch({
    queryKey: ["tricks"],
    staleTime: STALE_MS,
    queryFn: async () =>
      (
        await supabase
          .from("tricks_view")
          .select(TRICK_SUMMARY)
          .order("order", { ascending: true })
          .retry(false)
          .throwOnError()
      ).data as TrickSummary[],
  });

export const useTopics = () =>
  useQueryFocusRefetch({
    queryKey: ["topics"],
    staleTime: STALE_MS,
    queryFn: async () => {
      const { data } = await supabase
        .from("tricks_view")
        .select("name, topics")
        .retry(false)
        .throwOnError();
      return Object.fromEntries(
        data.map(({ name, topics }) => [name, topics as unknown as Topics]),
      );
    },
  });

export const useTrickFamilies = () =>
  useQueryFocusRefetch({
    queryKey: ["trick-families"],
    staleTime: STALE_MS,
    queryFn: async () =>
      (
        await supabase
          .from("trick_families")
          .select(TRICK_FAMILY)
          .order("order", { ascending: true })
          .retry(false)
          .throwOnError()
      ).data as TrickFamily[],
  });

export const trickQuery = (name: string) =>
  queryOptions({
    queryKey: ["trick", name] as readonly unknown[],
    staleTime: STALE_MS,
    queryFn: async () =>
      (
        await supabase
          .from("tricks_view")
          .select(TRICK)
          .eq("name", name)
          .maybeSingle()
          .retry(false)
          .throwOnError()
      ).data as unknown as Trick | null,
  });

export const prefetchTrick = (name: string) => {
  queryClient.query(trickQuery(name)).catch(() => undefined);
};

export const useTrick = (name: string) =>
  useQueryFocusRefetch(trickQuery(name));
