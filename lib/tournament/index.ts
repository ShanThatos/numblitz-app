import { Subject, TestReview, Tournament } from "~/api/tournaments";
import { MathProblem } from "~/api/types";
import { DateTime } from "luxon";

export const LEVELS = { elementary: "Elementary", middle: "Middle school" };

export const SUBJECTS: Record<Subject, string> = {
  number_sense: "Number sense",
  math: "General math",
};

/** The grades that take each test. The server has the same (`GRADES` in handler.ts). */
const GRADES = { elementary: [3, 5], middle: [6, 8] };

/** Every grade that NumBlitz is for. */
export const ALL_GRADES = [3, 4, 5, 6, 7, 8];

/** "3 to 8" */
export const gradesOf = (levels: Tournament["level"][]) => {
  const grades = levels.flatMap((level) => GRADES[level]);
  return `${Math.min(...grades).toString()} to ${Math.max(...grades).toString()}`;
};

const TEXAS = "America/Chicago";

/** On one line: "4:50 PM" with a space that doesn’t break. */
const timeOfDay = (time: DateTime) =>
  time.toFormat(time.minute ? "h:mm\u00A0a" : "h\u00A0a");

const isTexasTime = (iso: string) =>
  DateTime.fromISO(iso).offset ===
  DateTime.fromISO(iso, { zone: TEXAS }).offset;

/** "4:50 PM", or "5:50 PM your time" outside Texas. */
export const hour = (iso: string) =>
  timeOfDay(DateTime.fromISO(iso)) + (isTexasTime(iso) ? "" : " your time");

/**
 * "January 2 at 9 AM", or "January 2 at 7:30 AM your time" outside Texas. With the date, because
 * "Saturday" alone could mean this week's.
 */
export const dayAndHour = (iso: string) =>
  `${DateTime.fromISO(iso).toFormat("LLLL d")} at ${hour(iso)}`;

/**
 * "Saturday, February 20, 9 AM to 5 PM Texas time". Outside Texas, "(10 AM to 6 PM your time)"
 * follows.
 */
export const hours = (
  tournament: Pick<Tournament, "opens_at" | "closes_at" | "minutes">,
) => {
  const { opens_at: opens, closes_at: closes, minutes } = tournament;
  const write = (zone?: string) => {
    const first = DateTime.fromISO(opens, { zone });
    // The last test ends this long after the last start.
    const last = DateTime.fromISO(closes, { zone }).plus({ minutes });
    const lastDay = first.hasSame(last, "day")
      ? ""
      : `${last.toFormat("cccc, LLLL d")}, `;
    return [
      `${first.toFormat("cccc, LLLL d")}, `,
      `${timeOfDay(first)} to ${lastDay}${timeOfDay(last)}`,
    ];
  };
  const [day, time] = write(TEXAS);
  const [ownDay, ownTime] = write();
  if (isTexasTime(opens)) return `${day}${time} Texas time`;
  return `${day}${time} Texas time (${ownDay === day ? "" : ownDay}${ownTime} your time)`;
};

/**
 * The tests of a competition to tell a student about, number sense first. Other grades have a test
 * of their own, but a student takes one of each subject, also after a new grade.
 */
export const testsFor = (competition: Tournament[]) =>
  (["number_sense", "math"] as const).flatMap((subject) => {
    const tests = competition.filter((x) => x.subject === subject);
    return tests.find((x) => x.entry) ?? tests.find((x) => x.suits) ?? [];
  });

/** The tests that the student took before a competition, newest first. */
export const takenBefore = (
  tests: Tournament[],
  { opens_at: opens }: Pick<Tournament, "opens_at">,
) => {
  return tests
    .flatMap((x) =>
      Date.parse(x.opens_at) < Date.parse(opens) && x.entry?.finished
        ? [{ ...x, entry: x.entry }]
        : [],
    )
    .sort((a, b) => Date.parse(b.closes_at) - Date.parse(a.closes_at));
};

/**
 * A number alone doesn't say what to do with it when only the choices name the form, as in "10"
 * with "1010 (base 2)". So it becomes "10 = ?".
 */
export const askedWithChoices = (question: string) =>
  /^\$[^$]+\$$/.test(question) &&
  !/[-+=!]|\\(times|div|dots|text)/.test(question)
    ? `${question.slice(0, -1)} = ?$`
    : question;

/** "Saturday, February 27", in Texas. */
export const competitionDay = (opens: string) =>
  DateTime.fromISO(opens, { zone: TEXAS }).toFormat("cccc, LLLL d");

/** The same as `hours`, without the first day. */
export const timesOf = (tournament: Parameters<typeof hours>[0]) =>
  hours(tournament).slice(`${competitionDay(tournament.opens_at)}, `.length);

/** "January 9", once for all tests of a day, in Texas. */
export const daysOf = (tests: Pick<Tournament, "opens_at">[]) => [
  ...new Set(
    tests.map(({ opens_at: opens }) =>
      DateTime.fromISO(opens, { zone: TEXAS }).toFormat("LLLL d"),
    ),
  ),
];

/** "March 31", in the time zone of the device. */
export const day = (iso: string) => DateTime.fromISO(iso).toFormat("LLLL d");

/** "February 20 to 21" */
export const dates = (opens: string, closes: string) => {
  const [first, last] = [DateTime.fromISO(opens), DateTime.fromISO(closes)];
  const start = first.toFormat("LLLL d");
  if (first.hasSame(last, "day")) return start;
  return `${start} to ${last.toFormat(first.hasSame(last, "month") ? "d" : "LLLL d")}`;
};

export const ordinal = (n: number) => {
  const teen = n % 100 > 10 && n % 100 < 14;
  const ending = teen ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n.toString()}${ending}`;
};

/** Students with the same score and misses share a place. */
export const withPlaces = <T extends { score: number; missed: number }>(
  sorted: T[],
) => {
  const places: number[] = [];
  sorted.forEach((entry, i) => {
    const before = sorted[i - 1] as T | undefined;
    const isTie =
      before?.score === entry.score && before.missed === entry.missed;
    places.push(isTie ? places[i - 1] : i + 1);
  });
  return sorted.map((entry, i) => ({ ...entry, place: places[i] }));
};

/** How a test is scored, in one sentence. */
export const pointsText = ({ right, wrong, skipped }: TestReview["points"]) => {
  const start = `+${right.toString()} for each right answer, −${(-wrong).toString()} for each`;
  return skipped === wrong
    ? `${start} miss.`
    : `${start} wrong one, ${skipped ? `−${(-skipped).toString()}` : "0"} for skipped.`;
};

/** The lowest and highest right answer. The server does the same (estimate.ts). */
export const estimateRange = (exact: number) => [
  Math.ceil(exact * 0.95 - 1e-9),
  Math.floor(exact * 1.05 + 1e-9),
];

/** Questions without a trick of their own. */
const NO_TRICK = ["estimate", "warmup"];

/** Every question of a test, with what the student did and how to solve it. */
export const questionsOf = ({
  marks,
  questions,
  answers,
  tricks,
  solutions,
  seconds,
}: TestReview) =>
  questions.map(({ choices, exact, ...question }, i) => {
    const problem: MathProblem = {
      ...question,
      ...(choices && { choices }),
    };
    return {
      number: i + 1,
      mark: marks[i],
      problem,
      exact,
      answer: answers[i] ?? "",
      seconds: seconds?.[i] ?? 0,
      solutions: solutions?.[i] ?? undefined,
      trick: NO_TRICK.includes(tricks[i]) ? undefined : tricks[i],
    };
  });

export type ReviewedQuestion = ReturnType<typeof questionsOf>[number];

export const isMiss = ({ mark }: ReviewedQuestion) =>
  mark === "wrong" || mark === "skipped";

/** The questions that took the most time, slowest first. */
export const slowestOf = (questions: ReviewedQuestion[]) =>
  questions
    .filter(({ seconds }) => seconds > 0)
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 10);

/** "9:05" */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60).toString()}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")}`;

/** "45 sec", "2 min" or "9 min 5 sec" */
export const duration = (time: number) => {
  const seconds = Math.round(time);
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [
    minutes && `${minutes.toString()} min`,
    (rest || !minutes) && `${rest.toString()} sec`,
  ]
    .filter(Boolean)
    .join(" ");
};

export const trickNamesOf = (questions: ReviewedQuestion[]) => [
  ...new Set(questions.flatMap(({ trick }) => trick ?? [])),
];

/** What others see, such as "Maya P.". The server does the same (names.ts). */
export const publicName = (name: string) => {
  const words = name.split(" ");
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
  return last ? `${words[0]} ${last.toUpperCase()}.` : words[0];
};

/** Only catches slips. The server checks it again. */
export const looksLikeEmail = (text: string) =>
  /^\S+@\S+\.\S+$/.test(text.trim());
