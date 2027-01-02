import AsyncStorage from "@react-native-async-storage/async-storage";

import type * as Kept from "~/lib/quiz/pendingScore";

jest.mock("~/lib/clients", () => ({ supabase: {} }));

const DAY_MS = 24 * 60 * 60_000;
const score = { modelId: 1, startedAt: 5, result: {} } as Kept.Score;
const load = () => {
  let kept!: typeof Kept;
  jest.isolateModules(() => {
    kept = jest.requireActual<typeof Kept>("~/lib/quiz/pendingScore");
  });
  return kept;
};
const stored = () => AsyncStorage.getItem("scores-to-save");

beforeEach(() => AsyncStorage.clear());

test("a score that waited over a week is deleted when the app opens", async () => {
  const entry = { ...score, userId: "a", at: Date.now() - 8 * DAY_MS };
  await AsyncStorage.setItem("scores-to-save", JSON.stringify([entry]));
  await load().forgetOldScores();
  expect(await stored()).toBeNull();
});

test("deleting an account forgets its scores and nobody else's", async () => {
  const { keepScore, forgetScoresOf } = load();
  await keepScore(score, "a");
  await keepScore({ ...score, startedAt: 6 }, "b");
  await forgetScoresOf("a");
  expect(await stored()).toContain('"userId":"b"');
  expect(await stored()).not.toContain('"userId":"a"');
});
