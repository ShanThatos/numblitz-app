import { MOST_SCREEN_PROBLEMS } from "~/api/customQuizzes";
import { MOST_QUIZ_PROBLEMS, MOST_QUIZ_TOPICS, QuizTopic } from "~/api/prints";

/** What someone picks for a quiz: how many problems of each topic, in the order they were picked. */

export interface QuizSize {
  /** Of all topics together. */
  most: number;
  /** Of a topic that was just picked, if there is room for so many. */
  first: number;
  /** What the buttons for more and fewer add and take. */
  step: number;
}
export const PAPER: QuizSize = { most: MOST_QUIZ_PROBLEMS, first: 10, step: 5 };
/** Short, so the first counts leave room for every topic. */
export const SCREEN: QuizSize = {
  most: MOST_SCREEN_PROBLEMS,
  first: 4,
  step: 1,
};

export const totalOf = (topics: QuizTopic[]) =>
  topics.reduce((sum, { count }) => sum + count, 0);

export const roomIn = (topics: QuizTopic[], { most }: QuizSize) =>
  most - totalOf(topics);

export const hasMostTopics = (topics: QuizTopic[]) =>
  topics.length >= MOST_QUIZ_TOPICS;

/** Picks a topic, or takes it out again. */
export const toggleTopic = (
  topics: QuizTopic[],
  name: string,
  size: QuizSize,
) => {
  if (topics.some((topic) => topic.name === name))
    return topics.filter((topic) => topic.name !== name);
  const count = Math.min(size.first, roomIn(topics, size));
  return count > 0 && !hasMostTopics(topics)
    ? [...topics, { name, count }]
    : topics;
};

/** Between 1 and what still fits. */
export const setCount = (
  topics: QuizTopic[],
  name: string,
  count: number,
  size: QuizSize,
) =>
  topics.map((topic) =>
    topic.name === name
      ? {
          name,
          count: Math.max(
            1,
            Math.min(count, topic.count + roomIn(topics, size)),
          ),
        }
      : topic,
  );

/** By steps, such as fives, and below the first one by one. */
export const nextCount = (count: number, up: boolean, step: number) => {
  if (up)
    return count < step ? count + 1 : (Math.floor(count / step) + 1) * step;
  return count <= step ? count - 1 : (Math.ceil(count / step) - 1) * step;
};
