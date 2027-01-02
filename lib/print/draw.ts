import { PrintedQuiz, PrintedTest, PrintFile } from "~/api/prints";

import type { PaperTopic } from "./quiz";

export const drawFile = async (
  file: PrintFile,
  print: PrintedTest | PrintedQuiz,
  topics: PaperTopic[] = [],
) => {
  if (print.subject === "worksheet") {
    const quiz = await import("./pdfs");
    const byName = new Map(topics.map((topic) => [topic.name, topic]));
    return {
      lessons: quiz.printExplanations,
      test: quiz.printQuiz,
      key: quiz.printQuizKey,
      all: quiz.printQuizAll,
    }[file](print, byName);
  }
  const { printAll, printKey, printTest } = await import("./pdfs");
  if (file === "lessons") throw new Error("a test has no explanations");
  return { test: printTest, key: printKey, all: printAll }[file](print);
};
