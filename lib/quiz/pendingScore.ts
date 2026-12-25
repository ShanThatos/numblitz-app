import AsyncStorage from "@react-native-async-storage/async-storage";
import { PracticeQuizScoreResult } from "~/api/types";
import { supabase } from "~/lib/clients";
import { Json } from "~/lib/database.types";

const KEY = "score-to-save";
const KEEP_FOR_MS = 30 * 60 * 1000;

export interface Score {
  modelId: number;
  result: PracticeQuizScoreResult;
}

export const saveScore = async (userId: string, { modelId, result }: Score) => {
  await supabase
    .from("scores")
    .insert({
      user_id: userId,
      model_id: modelId,
      type: "practice_quiz",
      result: result as unknown as Json,
    })
    .throwOnError();
};

/** Only that it was finished: it takes the trick off a member's list. */
export const savePractice = async (userId: string, modelId: number) => {
  await supabase
    .from("scores")
    .insert({
      user_id: userId,
      model_id: modelId,
      type: "practice",
      result: {},
    })
    .throwOnError();
};

/** On the website, signing in loads the page again, so the score waits here. */
export const keepScoreForSignIn = (score: Score) =>
  AsyncStorage.setItem(KEY, JSON.stringify({ ...score, at: Date.now() }));

export const saveKeptScore = async (userId: string) => {
  const kept = await AsyncStorage.getItem(KEY);
  if (!kept) return;
  // Removed first, so that it can never be saved twice.
  await AsyncStorage.removeItem(KEY);
  const { at, ...score } = JSON.parse(kept) as Score & { at: number };
  if (Date.now() - at < KEEP_FOR_MS) await saveScore(userId, score);
};
