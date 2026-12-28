import { supabase } from "~/lib/clients";

import type { PaperTopic } from "~/lib/print/quiz";

/** Topics with their explanations, to print them. */
export const getPaperTopics = async (names: string[]) => {
  const [{ data: tricks }, { data: families }] = await Promise.all([
    supabase
      .from("tricks_view")
      .select("name, category_name, title, family, lesson")
      .in("name", names)
      .throwOnError(),
    supabase.from("trick_families").select("name, tab").throwOnError(),
  ]);
  const tabs = new Map(families.map(({ name, tab }) => [name, tab]));
  return tricks.map(({ family, ...trick }) => ({
    ...trick,
    tab: tabs.get(family),
  })) as unknown as PaperTopic[];
};
