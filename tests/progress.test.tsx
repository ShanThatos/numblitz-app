import { tricksToFix } from "~/api/progress";
import { TrickSummary } from "~/api/tricks";

jest.mock("~/lib/clients", () => ({ supabase: {} }));

test("finds the pages of the tricks to practice, in the same order", () => {
  const [a, b] = ["a", "b"].map((name) => ({ name }) as TrickSummary);
  const progress = {
    to_fix: [{ trick: "b" }, { trick: "gone" }, { trick: "a" }],
  };
  expect(tricksToFix(progress, [a, b])).toEqual([b, a]);
});
