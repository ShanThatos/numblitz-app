import { queryOptions } from "@tanstack/react-query";
import { supabase } from "~/lib/clients";
import { queryClient } from "~/lib/queryClient";
import { Topics } from "~/lib/topicSearch";
import { TRICK, TRICK_FAMILY, TRICK_SUMMARY } from "~/lib/trickColumns";
import { Lesson } from "~/lib/trickPage";
import { useQueryFocusRefetch } from "./utils";

/** How the answer comes out of a trick, which decides where typing starts. */
export type Typing = "left-to-right" | "right-to-left" | "two-parts";

export interface TrickSummary {
  id: number;
  name: string;
  /** Only part of the address. Tricks are sorted by family. */
  category_name: string;
  title: string;
  family: string;
  example: string;
  /** Null if only middle school tests ask it, or else "main". */
  elementary: "main" | null;
  /** What a concept's page has, in a few words. Mental math tricks have none. */
  inside: string | null;
  /** The heading it stands under in its drawer. Short drawers have none. */
  section: string | null;
  /** Its name under that heading, where the heading says the rest. */
  short: string | null;
  /** Whether its practice and quizzes are for members. Its page never is. */
  for_members: boolean;
}

export type TopicLink = Pick<TrickSummary, "name" | "category_name" | "title">;

export interface Trick extends TrickSummary {
  /** By the name of the kind of problem, with "*" for all others. */
  typing: Record<string, Typing | undefined>;
  /** Whether its quiz has a clock. Only where being fast is the point. */
  timed: boolean;
  lesson: Lesson;
  /** What follows the name in the browser's title, in words that families search for. */
  searched: string | null;
  /** Topics that belong to this one. */
  related: TopicLink[] | null;
  /** What this one uses, called by the name of that skill, such as Multiplying by 111. */
  builds_on: (TopicLink & { section: string | null })[] | null;
  /** The name and tab of its drawer. */
  drawer: { title: string; tab: LearnTab };
}

/** The parts of Learn. */
export type LearnTab = "mental" | "concepts" | "problems";

/** A drawer. */
export interface TrickFamily {
  name: string;
  tab: LearnTab;
  display_name: string;
  /** What is inside, in a few words. */
  about: string;
  /** The same for elementary school, where that differs. */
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

/** What the pages can be found by, besides their titles. Only the search needs it. */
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

/** Null when there is no such trick. */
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

/** Starts loading a trick that is about to be opened. */
export const prefetchTrick = (name: string) => {
  queryClient
    .query(trickQuery(name))
    // The trick's page tries again, and says so if that fails.
    .catch(() => undefined);
};

export const useTrick = (name: string) =>
  useQueryFocusRefetch(trickQuery(name));
