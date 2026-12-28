import { MOST_QUIZ_PROBLEMS, MOST_QUIZ_TOPICS, QuizTopic } from "~/api/prints";

/** What someone picks for a quiz: how many problems of each topic, in the order they were picked. */

/** Of a topic that was just picked, if there is room for so many. */
const FIRST_COUNT = 10;
export const STEP = 5;

export const totalOf = (topics: QuizTopic[]) =>
  topics.reduce((sum, { count }) => sum + count, 0);

export const roomIn = (topics: QuizTopic[]) =>
  MOST_QUIZ_PROBLEMS - totalOf(topics);

export const hasMostTopics = (topics: QuizTopic[]) =>
  topics.length >= MOST_QUIZ_TOPICS;

/** Picks a topic, or takes it out again. */
export const toggleTopic = (topics: QuizTopic[], name: string) => {
  if (topics.some((topic) => topic.name === name))
    return topics.filter((topic) => topic.name !== name);
  const count = Math.min(FIRST_COUNT, roomIn(topics));
  return count > 0 && !hasMostTopics(topics)
    ? [...topics, { name, count }]
    : topics;
};

/** Between 1 and what still fits. */
export const setCount = (topics: QuizTopic[], name: string, count: number) =>
  topics.map((topic) =>
    topic.name === name
      ? {
          name,
          count: Math.max(1, Math.min(count, topic.count + roomIn(topics))),
        }
      : topic,
  );

/** By fives, and below 5 one by one. */
export const nextCount = (count: number, up: boolean) => {
  if (up)
    return count < STEP ? count + 1 : (Math.floor(count / STEP) + 1) * STEP;
  return count <= STEP ? count - 1 : (Math.ceil(count / STEP) - 1) * STEP;
};
