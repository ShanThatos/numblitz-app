import { findSuggestion } from "~/api/suggestion";

import type { TrickSummary } from "~/api/tricks";

jest.mock("~/lib/clients", () => ({ supabase: {} }));

const tricks = [1, 2, 3].map(
  (id) => ({ id, name: `trick_${id.toString()}` }) as TrickSummary,
);
const [, second, third] = tricks;

it("suggests what a member missed before anything else", () => {
  const progress = { to_fix: [{ trick: "elsewhere" }, { trick: "trick_3" }] };
  expect(findSuggestion(tricks, { 2: 70 }, progress)?.trick).toBe(third);
});

it("suggests the quiz that was closest to done", () => {
  expect(findSuggestion(tricks, { 1: 100, 2: 70, 3: 40 })).toEqual({
    trick: second,
    why: "Try again: you got 70%",
  });
});

it("suggests nothing without a quiz to improve", () => {
  expect(findSuggestion(tricks)).toBeUndefined();
  expect(findSuggestion(tricks, { 1: 100, 2: 0 })).toBeUndefined();
});
