import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { profileQuery, useProfile } from "~/api/profile";
import { readJson } from "~/lib/check";
import { supabase } from "~/lib/clients";
import * as z from "zod/mini";

import type { TrickSummary } from "~/api/tricks";

export const Level = z.enum(["elementary", "middle"]);
export type Level = z.infer<typeof Level>;

/** Must match `GRADES` in lib/tournament. */
const HIGHEST_ELEMENTARY = 5;

const Choice = z.object({
  level: Level,
  grade: z.nullable(z.number()),
});
type Choice = z.infer<typeof Choice>;

export const levelFor = (
  choice: Choice | null | undefined,
  grade: number | null,
): Level => {
  if (choice?.grade === grade) return choice.level;
  return grade !== null && grade <= HIGHEST_ELEMENTARY
    ? "elementary"
    : "middle";
};

export const isForLevel = (
  { elementary }: Pick<TrickSummary, "elementary">,
  level: Level,
) => level === "middle" || elementary !== null;

const KEY = "level";
const QUERY_KEY = ["level"];
const CHOICE_QUERY = {
  queryKey: QUERY_KEY,
  queryFn: async (): Promise<Choice | null> => {
    try {
      return readJson(Choice, await AsyncStorage.getItem(KEY));
    } catch (error) {
      // The browser may refuse to store anything.
      console.error(error);
      return null;
    }
  },
  staleTime: Infinity,
  gcTime: Infinity,
};

/** A request must not go out before the student's grade is known. */
export const findLevel = async (client: QueryClient): Promise<Level> => {
  const choice = await client.query({
    ...CHOICE_QUERY,
    staleTime: "static",
  });
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) return levelFor(choice, null);
  try {
    const profile = await client.query({
      ...profileQuery(id),
      staleTime: "static",
    });
    return levelFor(choice, profile.data.grade);
  } catch (error) {
    console.error(error);
    return choice?.level ?? "middle";
  }
};

export const useLevel = () => {
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const grade = profile?.data.grade ?? null;
  const { data: choice } = useQuery(CHOICE_QUERY);
  return {
    level: levelFor(choice, grade),
    setLevel: (level: Level) => {
      const next: Choice = { level, grade };
      queryClient.setQueryData(QUERY_KEY, next);
      void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(console.error);
    },
  };
};
