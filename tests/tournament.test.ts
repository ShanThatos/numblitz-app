import { TestReview, Tournament } from "~/api/tournaments";
import { parseMathText } from "~/lib/math";
import {
  askedWithChoices,
  datesOf,
  dayAndHour,
  duration,
  gradesOf,
  isMiss,
  lastStart,
  ordinal,
  pointsText,
  publicName,
  questionsOf,
  slowestOf,
  takenBefore,
  testsFor,
  timesOf,
  trickNamesOf,
  withPlaces,
} from "~/lib/tournament";
import { Settings } from "luxon";

describe("a competition with several tests", () => {
  const makeTest = (
    subject: Tournament["subject"],
    level: Tournament["level"],
    changes: Partial<Tournament> = {},
  ) =>
    ({ subject, level, suits: false, entry: null, ...changes }) as Tournament;
  const young = makeTest("number_sense", "elementary");
  const older = makeTest("number_sense", "middle", { suits: true });
  const math = makeTest("math", "middle", { suits: true });

  test("gives a student one test of each subject, number sense first", () => {
    expect(testsFor([math, young, older])).toEqual([older, math]);
    expect(testsFor([young, { ...older, suits: false }])).toEqual([]);
  });

  test("gives elementary students both subjects too", () => {
    const youngMath = makeTest("math", "elementary", { suits: true });
    const youngSense = { ...young, suits: true };
    const others = [older, math].map((x) => ({ ...x, suits: false }));
    expect(testsFor([...others, youngMath, youngSense])).toEqual([
      youngSense,
      youngMath,
    ]);
  });

  test("keeps to the test that was taken before a new grade", () => {
    const taken = {
      ...young,
      entry: { id: "1", finished: true, score: 5 },
    };
    expect(testsFor([taken, older, math])).toEqual([taken, math]);
  });
});

test("lists the competitions taken before, newest first", () => {
  const make = (id: string, day: number, start: number, finished = true) =>
    ({
      id,
      opens_at: `2027-01-0${day.toString()}T15:00:00Z`,
      closes_at: `2027-01-0${day.toString()}T22:${start.toString()}:00Z`,
      entry: finished ? { id, finished, score: 5 } : null,
    }) as Tournament;
  const tests = [
    make("old", 1, 50),
    make("math", 2, 20),
    make("number sense", 2, 50),
    make("not taken", 3, 50, false),
    make("next", 9, 50, false),
  ];
  expect(takenBefore(tests, tests[4]).map(({ id }) => id)).toEqual([
    "number sense",
    "math",
    "old",
  ]);
  expect(takenBefore([], tests[4])).toEqual([]);
});

test.each([
  ["$10$", "$10 = ?$"],
  ["$12_3$", "$12_3 = ?$"],
  ["$.\\overline{1}$", "$.\\overline{1} = ?$"],
  ["$11.\\overline{1}\\%$", "$11.\\overline{1}\\% = ?$"],
  ["$\\frac{1}{4}$", "$\\frac{1}{4} = ?$"],
])("asks for another form of %s", (question, asked) => {
  expect(askedWithChoices(question)).toBe(asked);
  expect(parseMathText(asked)).not.toBeNull();
});

test.each([
  "$100 \\div 4$",
  "$9! \\times 9!$",
  "$\\text{GCF}(4, 6)$",
  "$\\frac{1}{97} - \\frac{1}{98}$",
  "What is $0$°C in °F?",
])("leaves %s as it is", (question) => {
  expect(askedWithChoices(question)).toBe(question);
});

describe("in Central Time and outside", () => {
  const { defaultZone } = Settings;
  afterEach(() => {
    Settings.defaultZone = defaultZone;
  });
  const competition = {
    opens_at: "2027-02-19T15:00:00Z",
    closes_at: "2027-02-21T01:50:00Z",
    minutes: 10,
  };
  const results = "2027-02-21T02:00:10+00:00";
  const oneDay = { ...competition, closes_at: "2027-02-19T22:50:00Z" };

  test.each([
    [
      "America/Chicago",
      "Friday 9\u00A0AM to Saturday 8\u00A0PM CT",
      "Saturday 7:50\u00A0PM",
      "February 20 at 8\u00A0PM",
      "Friday 9\u00A0AM to 5\u00A0PM CT",
      "February 19 to 20",
    ],
    [
      "America/New_York",
      "Friday 10\u00A0AM to Saturday 9\u00A0PM your time",
      "Saturday 8:50\u00A0PM your time",
      "February 20 at 9\u00A0PM your time",
      "Friday 10\u00A0AM to 6\u00A0PM your time",
      "February 19 to 20",
    ],
    [
      "Asia/Kolkata",
      "Friday 8:30\u00A0PM to Sunday 7:30\u00A0AM your time",
      "Sunday 7:20\u00A0AM your time",
      "February 21 at 7:30\u00A0AM your time",
      "Friday 8:30\u00A0PM to Saturday 4:30\u00A0AM your time",
      "February 19 to 21",
    ],
  ])(
    "writes when a competition is, in %s",
    (zone, times, last, out, short, dates) => {
      Settings.defaultZone = zone;
      expect(timesOf(competition)).toBe(times);
      expect(lastStart(competition)).toBe(last);
      expect(dayAndHour(results)).toBe(out);
      expect(timesOf(oneDay)).toBe(short);
      expect(datesOf(competition)).toBe(dates);
    },
  );

  test("keeps the hours in summer time", () => {
    Settings.defaultZone = "America/Chicago";
    const summer = {
      opens_at: "2027-04-09T14:00:00Z",
      closes_at: "2027-04-11T00:50:00Z",
      minutes: 10,
    };
    expect(timesOf(summer)).toBe("Friday 9\u00A0AM to Saturday 8\u00A0PM CT");
    expect(lastStart(oneDay)).toBe("4:50\u00A0PM");
  });
});

test("writes the dates", () => {
  const dates = (opens: string, closes: string) =>
    datesOf({ opens_at: opens, closes_at: closes });
  expect(dates("2027-04-30T09:00:00", "2027-05-01T19:50:00")).toBe(
    "April 30 to May 1",
  );
  expect(dates("2027-05-08T09:00:00", "2027-05-08T16:50:00")).toBe("May 8");
});

test("writes who can compete", () => {
  expect(gradesOf(["middle", "elementary"])).toBe("3 to 8");
  expect(gradesOf(["middle"])).toBe("6 to 8");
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

test("goes over every question, with the misses and the slowest ones", () => {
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
    seconds: [4, 30, 0, 45, 2, 0],
  } as TestReview;
  const all = questionsOf(review);
  expect(all.map(({ mark }) => mark)).toEqual(review.marks);
  expect(slowestOf(all).map(({ number }) => number)).toEqual([4, 2, 1, 5]);
  // Tests from before we counted the time.
  expect(slowestOf(questionsOf({ ...review, seconds: [] }))).toEqual([]);
  const misses = all.filter(isMiss);
  expect(misses.map(({ number, trick }) => [number, trick])).toEqual([
    [2, "b"],
    [3, "b"],
    [4, undefined],
    [5, undefined],
  ]);
  expect(trickNamesOf(misses)).toEqual(["b"]);
});

test("writes how long something took", () => {
  expect([0, 45, 60, 119.7, 605].map(duration)).toEqual([
    "0 sec",
    "45 sec",
    "1 min",
    "2 min",
    "10 min 5 sec",
  ]);
});

test("shows others a first name and an initial", () => {
  expect(["Maya Patel", "Mary Ann smith", "Leo"].map(publicName)).toEqual([
    "Maya P.",
    "Mary S.",
    "Leo",
  ]);
});

test("says how a test is scored", () => {
  expect(pointsText({ right: 5, wrong: -4, skipped: -4 })).toBe(
    "+5 for each right answer, −4 for each miss.",
  );
  expect(pointsText({ right: 5, wrong: -2, skipped: 0 })).toBe(
    "+5 for each right answer, −2 for each wrong one, 0 for skipped.",
  );
});
