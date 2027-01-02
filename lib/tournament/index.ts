import { Subject, TestReview, Tournament } from "~/api/tournaments";
import { MathProblem } from "~/api/types";
import { DateTime } from "luxon";

export const LEVELS = { elementary: "Elementary", middle: "Middle School" };

export const SUBJECTS: Record<Subject, string> = {
  number_sense: "Number Sense",
  math: "General Math",
};

/** Must match `GRADES` in the server's handler.ts. */
const GRADES = { elementary: [3, 5], middle: [6, 8] };

export const ALL_GRADES = [3, 4, 5, 6, 7, 8];

export const gradesOf = (levels: Tournament["level"][]) => {
  const grades = levels.flatMap((level) => GRADES[level]);
  return `${Math.min(...grades).toString()} to ${Math.max(...grades).toString()}`;
};

const CENTRAL = "America/Chicago";

const timeOfDay = (time: DateTime) =>
  time.toFormat(time.minute ? "h:mm\u00A0a" : "h\u00A0a");

const isCentralTime = (iso: string) =>
  DateTime.fromISO(iso).offset ===
  DateTime.fromISO(iso, { zone: CENTRAL }).offset;

const hour = (iso: string) =>
  timeOfDay(DateTime.fromISO(iso)) + (isCentralTime(iso) ? "" : " your time");

export const dayAndHour = (iso: string) =>
  `${DateTime.fromISO(iso).toFormat("LLLL d")} at ${hour(iso)}`;

type Times = Pick<Tournament, "opens_at" | "closes_at" | "minutes">;

export const lastStart = ({ opens_at: opens, closes_at: closes }: Times) => {
  const last = DateTime.fromISO(closes);
  const weekday = last.hasSame(DateTime.fromISO(opens), "day")
    ? ""
    : `${last.toFormat("cccc")} `;
  return weekday + hour(closes);
};

export const timesOf = ({
  opens_at: opens,
  closes_at: closes,
  minutes,
}: Times) => {
  const first = DateTime.fromISO(opens);
  const last = DateTime.fromISO(closes).plus({ minutes });
  const write = (time: DateTime) =>
    `${time.toFormat("cccc")} ${timeOfDay(time)}`;
  const end = first.hasSame(last, "day") ? timeOfDay(last) : write(last);
  return `${write(first)} to ${end} ${isCentralTime(opens) ? "CT" : "your time"}`;
};

export const testsFor = (competition: Tournament[]) =>
  (["number_sense", "math"] as const).flatMap((subject) => {
    const tests = competition.filter((x) => x.subject === subject);
    return tests.find((x) => x.entry) ?? tests.find((x) => x.suits) ?? [];
  });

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

export const datesOf = ({
  opens_at: opens,
  closes_at: closes,
}: Pick<Tournament, "opens_at" | "closes_at">) => {
  const [first, last] = [DateTime.fromISO(opens), DateTime.fromISO(closes)];
  const start = first.toFormat("LLLL d");
  if (first.hasSame(last, "day")) return start;
  return `${start} to ${last.toFormat(first.hasSame(last, "month") ? "d" : "LLLL d")}`;
};

export const day = (iso: string) => DateTime.fromISO(iso).toFormat("LLLL d");

export const ordinal = (n: number) => {
  const teen = n % 100 > 10 && n % 100 < 14;
  const ending = teen ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n.toString()}${ending}`;
};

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

export const pointsText = ({ right, wrong, skipped }: TestReview["points"]) => {
  const start = `+${right.toString()} for each right answer, −${(-wrong).toString()} for each`;
  return skipped === wrong
    ? `${start} miss.`
    : `${start} wrong one, ${skipped ? `−${(-skipped).toString()}` : "0"} for skipped.`;
};

const NO_TRICK = ["estimate", "warmup"];

export type QuestionsReview = Pick<
  TestReview,
  "marks" | "questions" | "answers" | "tricks" | "solutions" | "seconds"
>;

export const questionsOf = ({
  marks,
  questions,
  answers,
  tricks,
  solutions,
  seconds,
}: QuestionsReview) =>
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

export const slowestOf = (questions: ReviewedQuestion[]) =>
  questions
    .filter(({ seconds }) => seconds > 0)
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 10);

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60).toString()}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")}`;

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

export const looksLikeEmail = (text: string) =>
  /^\S+@\S+\.\S+$/.test(text.trim());
