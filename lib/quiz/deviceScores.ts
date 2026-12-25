import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "best-scores";

/** The best score for each trick, by its id. */
export type BestScores = Record<number, number | undefined>;

/**
 * The best scores of whoever uses this device without an account. They never
 * leave it, and signing in deletes them, because a shared computer can't tell
 * whose they are.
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

export const deleteDeviceScores = () => AsyncStorage.removeItem(KEY);
