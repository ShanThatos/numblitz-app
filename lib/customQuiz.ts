import { TakenQuiz } from "~/api/customQuizzes";
import { QuizTopic } from "~/api/prints";
import { TrickSummary } from "~/api/tricks";
import { topicsLine } from "~/lib/print/topicsLine";

/** Such as "Squares, FOIL and 2 more". */
export const quizName = (
  topics: QuizTopic[],
  tricks: TrickSummary[] | undefined,
) =>
  topicsLine(
    topics.flatMap(
      ({ name }) => tricks?.find((trick) => trick.name === name)?.title ?? [],
    ),
  ) || "Custom quiz";

const percent = (right: number, all: number) =>
  Math.round((right * 100) / Math.max(all, 1));

/** Such as "85%", or nothing before it is finished. */
export const scoreOf = ({ correct, length }: TakenQuiz) =>
  correct === null ? undefined : `${percent(correct, length).toString()}%`;

/** For each topic, how many of its problems are right. */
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
