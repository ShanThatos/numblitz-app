import { PrintedQuiz, PrintedTest, PrintFile } from "~/api/prints";

import type { PaperTopic } from "./quiz";

/** Only the page for printing needs the font for paper, so others don't load it. */
export const drawFile = async (
  file: PrintFile,
  print: PrintedTest | PrintedQuiz,
  /** Of a quiz, with their explanations. */
  topics: PaperTopic[] = [],
) => {
  if (print.subject === "worksheet") {
    const quiz = await import("./quiz");
    const byName = new Map(topics.map((topic) => [topic.name, topic]));
    return {
      lessons: quiz.printExplanations,
      test: quiz.printQuiz,
      key: quiz.printQuizKey,
      all: quiz.printQuizAll,
    }[file](print, byName);
  }
  const { printAll, printKey, printTest } = await import("./test");
  if (file === "lessons") throw new Error("a test has no explanations");
  return { test: printTest, key: printKey, all: printAll }[file](print);
};
