import { TestReview } from "~/api/tournaments";
import { MathProblem } from "~/api/types";
import { DateTime } from "luxon";

export const LEVELS = { elementary: "Elementary", middle: "Middle school" };

/** "Saturday 7 AM", or "7:30 AM" when it isn't a full hour. */
export const dayAndHour = (iso: string) => {
  const time = DateTime.fromISO(iso);
  return time.toFormat(time.minute ? "cccc h:mm a" : "cccc h a");
};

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

/** Questions without a trick of their own. */
const NO_TRICK = ["estimate", "warmup"];

/** The questions that cost points, in the order of the test. */
export const missesOf = ({ marks, questions, answers, tricks }: TestReview) =>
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
