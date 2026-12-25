import { render, screen } from "@testing-library/react-native";
import { MemberProgress, withTricks } from "~/api/progress";
import { TrickSummary } from "~/api/tricks";
import { PracticeResults } from "~/components/screens/progress/PracticeResults";
import { shareProblems } from "~/lib/tournament/practice";
import { makeProblem } from "./problems";

jest.mock("~/lib/clients", () => ({ supabase: {} }));
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

const trick = (name: string) =>
  ({
    name,
    title: `Trick ${name}`,
    category_name: "x",
    example: "2",
  }) as TrickSummary;

test("shares 20 problems among the tricks", () => {
  const counts = (n: number) =>
    shareProblems(Array.from({ length: n }, (_, i) => i.toString())).map(
      ([, count]) => count,
    );
  expect(counts(1)).toEqual([20]);
  expect(counts(6)).toEqual([4, 4, 3, 3, 3, 3]);
  expect(counts(30)).toEqual(Array(20).fill(1));
});

test("leaves out questions without a trick of their own", () => {
  const { toFix, fixed } = withTricks(
    {
      to_fix: [
        { trick: "estimate", streak: 1 },
        { trick: "a", streak: 2 },
      ],
      fixed: ["warmup", "b"],
    },
    [trick("a"), trick("b")],
  );
  expect(toFix).toEqual([{ trick: trick("a"), streak: 2 }]);
  expect(fixed).toEqual([trick("b")]);
});

const results = (toFix: MemberProgress["to_fix"]) => (
  <PracticeResults
    tricks={[trick("a"), trick("b")]}
    problems={[makeProblem(), makeProblem()]}
    answers={["$5$", "$6$"]}
    after={{ to_fix: toFix }}
    left={toFix.length}
    onClose={jest.fn()}
    onMore={jest.fn()}
  />
);

test("says which tricks a practice fixed", async () => {
  const view = await render(results([{ trick: "b", streak: 1 }]));
  screen.getByText("trick fixed");
  screen.getByText("1 to go");
  screen.getByText("1 of 2 right");
  screen.getByText("Practice the last one");
  await view.rerender(results([]));
  screen.getByText("tricks fixed");
  screen.getByText("None left!");
  screen.getByText("Done");
});
