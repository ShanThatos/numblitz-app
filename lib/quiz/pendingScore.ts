import AsyncStorage from "@react-native-async-storage/async-storage";
import { PracticeQuizScoreResult } from "~/api/types";
import { readJson } from "~/lib/check";
import { supabase } from "~/lib/clients";
import { Json } from "~/lib/database.types";
import * as z from "zod/mini";

const KEY = "scores-to-save";
const MINUTE_MS = 60_000;
const KEEP_FOR_SIGN_IN_MS = 30 * MINUTE_MS;
const KEEP_MS = 7 * 24 * 60 * MINUTE_MS;
const SAVED_ALREADY = "23505";

const Score = z.object({
  modelId: z.number(),
  /** When the quiz started. The database takes each quiz only once. */
  startedAt: z.number(),
  // Unchecked, because a detail must not lose someone's score.
  result: z.custom<PracticeQuizScoreResult>(),
});
export type Score = z.infer<typeof Score>;

const KeptScore = z.extend(Score, {
  /** Null for whoever signs in next. */
  userId: z.nullable(z.string()),
  at: z.number(),
});
type KeptScore = z.infer<typeof KeptScore>;

const isFresh = ({ userId, at }: KeptScore) =>
  Date.now() - at < (userId ? KEEP_MS : KEEP_FOR_SIGN_IN_MS);

const read = async () => {
  try {
    const scores = await AsyncStorage.getItem(KEY);
    return (readJson(z.array(KeptScore), scores) ?? []).filter(isFresh);
  } catch (error) {
    // The browser may refuse to store anything.
    console.error(error);
    return [];
  }
};

let kept: Promise<KeptScore[]> | undefined;
const change = async (to: (scores: KeptScore[]) => KeptScore[]) => {
  kept = (kept ?? read()).then(to);
  const scores = await kept;
  await (
    scores.length
      ? AsyncStorage.setItem(KEY, JSON.stringify(scores))
      : AsyncStorage.removeItem(KEY)
  ).catch(console.error);
};

const isSameQuiz = (a: Score, b: Score) =>
  a.modelId === b.modelId && a.startedAt === b.startedAt;

/** On the device until the account has it, so that closing the app loses nothing. */
export const keepScore = (score: Score, userId: string | null) =>
  change((scores) => [
    ...scores.filter((other) => !isSameQuiz(other, score)),
    { ...score, userId, at: Date.now() },
  ]);

/** As the privacy policy promises. */
export const forgetOldScores = () => change((scores) => scores.filter(isFresh));

export const forgetScoresOf = (userId: string) =>
  change((scores) => scores.filter((score) => score.userId !== userId));

export const saveKeptScores = async (userId: string) => {
  kept ??= read();
  const own = (await kept).filter(
    (score) => isFresh(score) && (score.userId ?? userId) === userId,
  );
  let failure: unknown;
  for (const score of own) {
    const { modelId, startedAt, result } = score;
    const { error } = await supabase.from("scores").insert({
      user_id: userId,
      model_id: modelId,
      type: "practice_quiz",
      result: result as unknown as Json,
      started_at: new Date(startedAt).toISOString(),
    });
    if (error && error.code !== SAVED_ALREADY) failure = error;
    else
      await change((scores) =>
        scores.filter((other) => !isSameQuiz(other, score)),
      );
  }
  // eslint-disable-next-line @typescript-eslint/only-throw-error -- it came from the database
  if (failure) throw failure;
  return own.length;
};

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
