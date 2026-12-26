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

const clock = (time: DateTime) => time.toFormat(time.minute ? "h:mm a" : "h a");

const isTexasTime = (iso: string) =>
  DateTime.fromISO(iso).offset ===
  DateTime.fromISO(iso, { zone: TEXAS }).offset;

/** "4:50 PM", or "5:50 PM your time" outside Texas. */
export const hour = (iso: string) =>
  clock(DateTime.fromISO(iso)) + (isTexasTime(iso) ? "" : " your time");

/**
 * "January 2, 9 AM", or "January 2, 7:30 AM your time" outside Texas. With the date, because
 * "Saturday" alone could mean this week's.
 */
export const dayAndHour = (iso: string) =>
  `${DateTime.fromISO(iso).toFormat("LLLL d")}, ${hour(iso)}`;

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
      `${clock(first)} to ${lastDay}${clock(last)}`,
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

/** The tests that the student took before a competition, the latest competition apart. */
export const takenBefore = (
  tests: Tournament[],
  { opens_at: opens }: Pick<Tournament, "opens_at">,
) => {
  const taken = tests
    .filter(
      (x) => Date.parse(x.opens_at) < Date.parse(opens) && x.entry?.finished,
    )
    .sort((a, b) => Date.parse(b.closes_at) - Date.parse(a.closes_at));
  const isLatest = (x: Tournament) => x.opens_at === taken[0].opens_at;
  return {
    latest: taken.filter(isLatest),
    earlier: taken.filter((x) => !isLatest(x)),
  };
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

/** "January 2", or "January 2, general math" */
export const datesOf = ({
  opens_at: opens,
  closes_at: closes,
  subject,
}: Pick<Tournament, "opens_at" | "closes_at" | "subject">) =>
  dates(opens, closes) + (subject === "math" ? ", general math" : "");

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
  const start = `${right.toString()} points for each right, ${(-wrong).toString()} off for each`;
  return skipped === wrong
    ? `${start} miss.`
    : `${start} wrong, ${skipped ? (-skipped).toString() : "nothing"} off for each skipped.`;
};

/** The lowest and highest right answer. The server does the same (estimate.ts). */
export const estimateRange = (exact: number) => [
  Math.ceil(exact * 0.95 - 1e-9),
  Math.floor(exact * 1.05 + 1e-9),
];

/** Questions without a trick of their own. */
const NO_TRICK = ["estimate", "warmup"];

/** The questions that cost points, in the order of the test. */
export const missesOf = ({
  marks,
  questions,
  answers,
  tricks,
  steps,
}: TestReview) =>
  marks.flatMap((mark, i) => {
    if (mark !== "wrong" && mark !== "skipped") return [];
    const { choices, exact, ...question } = questions[i];
    const problem: MathProblem = {
      ...question,
      ...(choices && { choices }),
    };
    return [
      {
        number: i + 1,
        mark,
        problem,
        exact,
        answer: answers[i] ?? "",
        steps: steps?.[i] ?? undefined,
        trick: NO_TRICK.includes(tricks[i]) ? undefined : tricks[i],
      },
    ];
  });

export type Miss = ReturnType<typeof missesOf>[number];

export const missedTrickNames = (misses: Miss[]) => [
  ...new Set(misses.flatMap(({ trick }) => trick ?? [])),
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
