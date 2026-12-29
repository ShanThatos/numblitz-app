import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { profileQuery, useProfile } from "~/api/profile";
import { supabase } from "~/lib/clients";

import type { TrickSummary } from "~/api/tricks";

export type Level = "elementary" | "middle";

/** The same grades as on the tests (`GRADES` in lib/tournament). */
const HIGHEST_ELEMENTARY = 5;

/** What was picked, and the grade the account had then. */
interface Choice {
  level: Level;
  grade: number | null;
}

/** The pick counts until the student's grade changes. Without either, all tricks show. */
export const levelFor = (
  choice: Choice | null | undefined,
  grade: number | null,
): Level => {
  if (choice?.grade === grade) return choice.level;
  return grade !== null && grade <= HIGHEST_ELEMENTARY
    ? "elementary"
    : "middle";
};

/** Middle school tests ask every trick. */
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
      return JSON.parse(
        (await AsyncStorage.getItem(KEY)) ?? "null",
      ) as Choice | null;
    } catch (error) {
      // The browser may refuse to store anything.
      console.error(error);
      return null;
    }
  },
  staleTime: Infinity,
  gcTime: Infinity,
};

/** For a request, which must not go out before the student's grade is known, and only once. */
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
    // Problems matter more than how hard they are.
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
