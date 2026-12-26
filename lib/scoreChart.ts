import { MemberProgress, PracticeTests } from "~/api/progress";

export interface TestScore {
  at: string;
  score: number;
  isCompetition: boolean;
}

/** Practice tests and competitions of one subject, in the order they were taken. */
export const scoresOf = (
  competitions: MemberProgress["tests"],
  practice: Pick<PracticeTests, "tests" | "older"> | null,
): TestScore[] =>
  [
    ...competitions.map(({ opens_at: at, score }) => ({
      at,
      score,
      isCompetition: true,
    })),
    ...(practice?.older ?? []).map(({ taken_at: at, score }) => ({
      at,
      score,
      isCompetition: false,
    })),
    ...(practice?.tests ?? []).map(({ started_at: at, score }) => ({
      at,
      score,
      isCompetition: false,
    })),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

/** Three to six round numbers that span all scores, and zero. */
export const ticksFor = (scores: number[]) => {
  const [low, high] = [Math.min(0, ...scores), Math.max(10, ...scores)];
  const step = [5, 10, 20, 25, 50, 100, 200].find(
    (size) => Math.ceil(high / size) - Math.floor(low / size) <= 4,
  );
  const size = step ?? 500;
  const first = Math.floor(low / size);
  return Array.from(
    { length: Math.ceil(high / size) - first + 1 },
    (_, i) => (first + i) * size,
  );
};
