import { supabase } from "~/lib/clients";
import { TrickPage } from "~/lib/trickPage";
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
}

export interface Trick extends TrickSummary {
  /** By the name of the kind of problem, with "*" for all others. */
  typing: Record<string, Typing | undefined>;
  page: TrickPage;
}

export interface TrickFamily {
  name: string;
  display_name: string;
}

const SUMMARY = "id, name, category_name, title, family, example" as const;

export const useTricks = () =>
  useQueryFocusRefetch({
    queryKey: ["tricks"],
    queryFn: async () =>
      (
        await supabase
          .from("tricks_view")
          .select(SUMMARY)
          .order("order", { ascending: true })
          .throwOnError()
      ).data as TrickSummary[],
  });

export const useTrickFamilies = () =>
  useQueryFocusRefetch({
    queryKey: ["trick-families"],
    queryFn: async () =>
      (
        await supabase
          .from("trick_families")
          .select("name, display_name")
          .order("order", { ascending: true })
          .throwOnError()
      ).data as TrickFamily[],
  });

/** Null when there is no such trick. */
export const useTrick = (name: string) =>
  useQueryFocusRefetch({
    queryKey: ["trick", name],
    queryFn: async () =>
      (
        await supabase
          .from("tricks_view")
          .select(`${SUMMARY}, typing, page`)
          .eq("name", name)
          .maybeSingle()
          .throwOnError()
      ).data as unknown as Trick | null,
  });

export const trickPath = (trick: Pick<Trick, "category_name" | "name">) =>
  `/practice/${trick.category_name}/${trick.name}` as const;
