import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "~/lib/clients";
import { Json } from "~/lib/database.types";

const KEY = "best-scores";

/** The best score for each trick, by its id. */
export type BestScores = Record<number, number | undefined>;

/**
 * The best scores of whoever uses this device without an account. A new account
 * takes them over. Any other sign-in only deletes them, because a shared
 * computer can't tell whose they are.
 */
export const getDeviceScores = async (): Promise<BestScores> => {
  try {
    const saved = JSON.parse(
      (await AsyncStorage.getItem(KEY)) ?? "{}",
    ) as BestScores | null;
    return saved ?? {};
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

/** For the account that just signed in. The database knows whether it is new. */
export const handOverDeviceScores = async () => {
  const best = await getDeviceScores();
  if (Object.keys(best).length) {
    // If this fails they stay here, and the next visit tries again.
    await supabase
      .rpc("take_device_scores", { best: best as Json })
      .throwOnError();
  }
  await AsyncStorage.removeItem(KEY);
};
