import { Subject } from "~/api/tournaments";
import { Level } from "~/lib/level";

/** What the page about one kind of test says, in the app and to search engines. */
export interface TestPage {
  title: string;
  intro: string;
  rules: string[];
  /** Which questions of the free samples it shows, counted from 0. Each needs steps and a topic. */
  questions: Record<Level, number[]>;
  /** The page about the other kind. */
  other: {
    href: "/number-sense-practice-test" | "/general-math-practice-test";
    name: string;
  };
}

const NOT_PART = "NumBlitz isn’t part of UIL or TMSCA.";

export const TEST_PAGES: Record<Subject, TestPage> = {
  number_sense: {
    title: "Number Sense Practice Test",
    intro:
      "A number sense test is a race in your head: 80 questions in 10 minutes, without scratch work or a calculator. Print one for free and try it.",
    rules: [
      "Go in order. The questions get harder along the way.",
      "A right answer earns 5 points.",
      "A wrong or skipped one costs 4 points, up to the last question you answer.",
      "A star (*) marks an estimate. Any whole number within 5% is right.",
      `Contests in Texas, such as UIL and TMSCA, have tests like this. ${NOT_PART}`,
    ],
    questions: {
      elementary: [8, 13, 18, 21, 37, 43, 56, 77],
      middle: [5, 8, 12, 24, 36, 41, 43, 54],
    },
    other: {
      href: "/general-math-practice-test",
      name: "General Math Practice Test",
    },
  },
  math: {
    title: "General Math Practice Test",
    intro:
      "A general math test has 50 multiple choice questions in 40 minutes, from fractions and percents to geometry and probability. Print one for free and try it.",
    rules: [
      "Work on paper, without a calculator.",
      "A right answer earns 5 points, and a wrong one costs 2.",
      "A skipped question costs nothing, so leave out what you can’t solve.",
      `TMSCA contests in Texas have tests like this. ${NOT_PART}`,
    ],
    questions: {
      elementary: [11, 16, 20, 25, 27, 38, 45, 48],
      middle: [13, 14, 16, 17, 32, 33, 41, 45],
    },
    other: {
      href: "/number-sense-practice-test",
      name: "Number Sense Practice Test",
    },
  },
};
