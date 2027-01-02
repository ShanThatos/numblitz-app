import AsyncStorage from "@react-native-async-storage/async-storage";
import { readJson } from "~/lib/check";
import { supabase } from "~/lib/clients";
import { Json } from "~/lib/database.types";
import * as z from "zod/mini";

const KEY = "best-scores";

const Stored = z.record(z.string(), z.number());
export type BestScores = Record<number, number | undefined>;

export const getDeviceScores = async (): Promise<BestScores> => {
  try {
    return readJson(Stored, await AsyncStorage.getItem(KEY)) ?? {};
  } catch (error) {
    // The browser may refuse to store anything. Quizzes still work.
    console.error(error);
    return {};
  }
};

export const keepDeviceScore = async (trickId: number, score: number) => {
  const best = await getDeviceScores();
  if (score <= (best[trickId] ?? -1)) return;
  await AsyncStorage.setItem(
    KEY,
    JSON.stringify({ ...best, [trickId]: score }),
  );
};

export const handOverDeviceScores = async () => {
  const best = await getDeviceScores();
  const hasAny = Object.keys(best).length > 0;
  if (hasAny) {
    await supabase
      .rpc("take_device_scores", { best: best as Json })
      .throwOnError();
  }
  await AsyncStorage.removeItem(KEY);
  return hasAny;
};
