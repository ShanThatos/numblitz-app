import { findNextTrick } from "~/api/nextTrick";
import { TrickSummary } from "~/api/tricks";

jest.mock("~/lib/clients", () => ({ supabase: {} }));

const trick = (id: number, family: string) => ({ id, family }) as TrickSummary;
const tricks = [
  trick(1, "a"),
  trick(2, "a"),
  trick(5, "b"),
  trick(3, "a"),
  trick(4, "a"),
];

test.each<[string, Record<number, number>, number, number | undefined]>([
  ["the one after it", {}, 2, 3],
  ["skipping what is done", { 3: 80 }, 2, 4],
  ["not skipping what isn't passed", { 3: 79 }, 2, 3],
  ["starting over at the end", { 1: 100 }, 4, 2],
  ["nothing once the drawer is done", { 1: 90, 3: 90, 4: 90 }, 2, undefined],
  ["nothing for a trick that is gone", {}, 9, undefined],
])("finds %s", (_name, best, from, next) => {
  expect(findNextTrick(tricks, best, from)?.id).toBe(next);
});
