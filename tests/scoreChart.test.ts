import { scoresOf, ticksFor } from "~/lib/scoreChart";

test("the scale spans all scores and zero, in round steps", () => {
  expect(ticksFor([46, 141])).toEqual([0, 50, 100, 150]);
  expect(ticksFor([-16, 12])).toEqual([-20, -10, 0, 10, 20]);
  expect(ticksFor([0])).toEqual([0, 5, 10]);
  expect(ticksFor([400])).toEqual([0, 100, 200, 300, 400]);
  for (let low = -320; low <= 400; low += 7) {
    for (let high = low; high <= 400; high += 11) {
      const ticks = ticksFor([low, high]);
      expect(ticks[0]).toBeLessThanOrEqual(Math.min(low, 0));
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(Math.max(high, 0));
      expect(ticks.length).toBeLessThanOrEqual(5);
    }
  }
});

test("competitions and practice tests stand in the order they were taken", () => {
  const scores = scoresOf(
    [{ entry: "c", opens_at: "2027-01-09T15:00:00Z", score: 85 }],
    {
      older: [{ taken_at: "2027-01-03T22:00:00Z", score: 38 }],
      tests: [
        { entry: "a", started_at: "2027-01-08T22:00:00Z", score: 74 },
        { entry: "b", started_at: "2027-01-11T22:00:00+00:00", score: 90 },
      ],
    },
  );
  expect(scores.map(({ score }) => score)).toEqual([38, 74, 85, 90]);
  expect(scores.map(({ isCompetition }) => isCompetition)).toEqual([
    false,
    false,
    true,
    false,
  ]);
  expect(scoresOf([], null)).toEqual([]);
});
