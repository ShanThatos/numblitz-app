import { TestReview } from "~/api/tournaments";
import {
  dates,
  dayAndHour,
  missedTrickNames,
  missesOf,
  ordinal,
  publicName,
  withPlaces,
} from "~/lib/tournament";

test("writes when a tournament is, in the reader's own time", () => {
  // Without a time zone these are local, like the reader's clock.
  expect(dayAndHour("2027-02-20T07:00:00")).toBe("Saturday 7 AM");
  expect(dayAndHour("2027-02-21T19:30:00")).toBe("Sunday 7:30 PM");
  expect(dates("2027-02-20T07:00:00", "2027-02-21T19:00:00")).toBe(
    "February 20 to 21",
  );
  expect(dates("2027-02-27T07:00:00", "2027-03-01T19:00:00")).toBe(
    "February 27 to March 1",
  );
  expect(dates("2027-02-20T07:00:00", "2027-02-20T19:00:00")).toBe(
    "February 20",
  );
});

test("writes places", () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 111, 122].map(ordinal)).toEqual(
    "1st 2nd 3rd 4th 11th 12th 13th 21st 111th 122nd".split(" "),
  );
  const entries = [
    [50, 0],
    [40, 1],
    [40, 1],
    [40, 2],
  ].map(([score, missed]) => ({ score, missed }));
  expect(withPlaces(entries).map(({ place }) => place)).toEqual([1, 2, 2, 4]);
});

test("collects the misses and the tricks behind them", () => {
  const question = {
    name: "part",
    question: "?",
    answer: "$5$",
    format: "number" as const,
    choices: null,
    units: "",
    rtl: false,
  };
  const review = {
    marks: ["right", "wrong", "skipped", "wrong", "wrong", "not reached"],
    tricks: ["a", "b", "b", "estimate", "warmup", "c"],
    questions: [0, 1, 2, 3, 4, 5].map((i) =>
      i === 3 ? { ...question, exact: 5 } : question,
    ),
    answers: ["$5$", "$6$", "$$", "$9$", "$6$"],
  } as TestReview;
  const misses = missesOf(review);
  expect(misses.map(({ number, trick }) => [number, trick])).toEqual([
    [2, "b"],
    [3, "b"],
    [4, undefined],
    [5, undefined],
  ]);
  expect(missedTrickNames(misses)).toEqual(["b"]);
});

test("shows others a first name and an initial", () => {
  expect(["Maya Patel", "Mary Ann smith", "Leo"].map(publicName)).toEqual([
    "Maya P.",
    "Mary S.",
    "Leo",
  ]);
});
