import { TakenQuiz } from "~/api/customQuizzes";
import { QuizTopic } from "~/api/prints";
import { TrickSummary } from "~/api/tricks";
import { topicsLine } from "~/lib/print/topicsLine";

export const quizName = (
  topics: QuizTopic[],
  tricks: TrickSummary[] | undefined,
) =>
  topicsLine(
    topics.flatMap(
      ({ name }) => tricks?.find((trick) => trick.name === name)?.title ?? [],
    ),
  ) || "Custom Quiz";

const percent = (right: number, all: number) =>
  Math.round((right * 100) / Math.max(all, 1));

export const scoreOf = ({ correct, length }: TakenQuiz) =>
  correct === null ? undefined : `${percent(correct, length).toString()}%`;

export const byTopic = (
  topics: QuizTopic[],
  tricks: string[],
  marks: string[],
) =>
  topics.map(({ name }) => {
    const own = marks.filter((_, i) => tricks[i] === name);
    return {
      name,
      right: own.filter((mark) => mark === "right").length,
      count: own.length,
    };
  });
