import { CustomQuiz } from "~/api/customQuizzes";
import { MemberProgress } from "~/api/progress";
import { TrickSummary } from "~/api/tricks";
import { quizName } from "~/lib/customQuiz";
import { SUBJECTS } from "~/lib/tournament";
import { DateTime } from "luxon";

export const practiceRows = (progress: MemberProgress | undefined) =>
  [
    ...(progress?.practice.tests ?? []).map((x) => ({
      ...x,
      title: SUBJECTS.number_sense,
    })),
    ...(progress?.math_practice?.tests ?? []).map((x) => ({
      ...x,
      title: SUBJECTS.math,
    })),
  ]
    .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
    .map(({ entry, title, started_at: at, score }) => ({
      key: entry,
      title,
      note: DateTime.fromISO(at).toFormat("LLLL d, h:mm a"),
      value: `${score.toString()} points`,
      href: `/tournament/results?entry=${entry}` as const,
    }));

export const quizRows = (
  quizzes: CustomQuiz[] = [],
  tricks: TrickSummary[] | undefined,
) =>
  quizzes.map(({ id, topics, taken }) => {
    const last = taken.find(({ finished }) => finished);
    return {
      key: id,
      title: quizName(topics, tricks),
      value:
        last &&
        `${(last.correct ?? 0).toString()} of ${last.length.toString()}`,
      href: `/custom-quiz?id=${id}` as const,
    };
  });
