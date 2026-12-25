import { MathProblem } from "~/api/types";

export const PROBLEM_COUNT = 20;

/** How many problems each trick gets. The first ones on the list get one more if needed. */
export const shareProblems = (
  tricks: string[],
): [trick: string, count: number][] => {
  const chosen = tricks.slice(0, PROBLEM_COUNT);
  const each = Math.floor(PROBLEM_COUNT / chosen.length);
  const left = PROBLEM_COUNT % chosen.length;
  return chosen.map((trick, i) => [trick, each + (i < left ? 1 : 0)]);
};

export interface PracticeProblem {
  trick: string;
  problem: MathProblem;
}

export const shuffle = <T>(items: T[]) =>
  items
    .map((item) => ({ item, at: Math.random() }))
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item);
