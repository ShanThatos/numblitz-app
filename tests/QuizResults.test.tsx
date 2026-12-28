import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useNextTrick } from "~/api/nextTrick";
import { TrickSummary } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import QuizResults from "~/components/screens/results/QuizResults";
import { getDeviceScores } from "~/lib/quiz/deviceScores";
import { makeProblem } from "./problems";

const mockFrom = jest.fn();
jest.mock("~/lib/clients", () => ({
  supabase: { from: (table: string) => mockFrom(table) as unknown },
}));
jest.mock("~/components/contexts/session", () => ({ useSession: jest.fn() }));
jest.mock("~/api/nextTrick", () => ({ useNextTrick: jest.fn() }));
const mockProgress = jest.fn();
jest.mock("~/api/progress", () => ({
  useProgress: ({ enabled }: { enabled: boolean }) => ({
    data: enabled ? (mockProgress() as unknown) : undefined,
  }),
}));
const mockSteps = jest.fn();
jest.mock("~/api/steps", () => ({
  useSolutions: (...args: unknown[]) => mockSteps(...args) as unknown,
}));
const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));

const problems = [1, 2, 3, 4].map(() => makeProblem());
const client = new QueryClient();
type Props = React.ComponentProps<typeof QuizResults>;

const resultsPage = (answers: string[], props: Partial<Props> = {}) => (
  <QueryClientProvider client={client}>
    <QuizResults
      trick={{ id: 7, name: "times_11", title: "Times 11" }}
      problems={problems}
      answers={answers}
      times={answers.map(() => 30)}
      time={90}
      timeRanOut={false}
      isPractice={false}
      timed
      isSaved={false}
      onSaved={jest.fn()}
      onRedo={jest.fn()}
      onNew={jest.fn()}
      onSeeTrick={jest.fn()}
      onNextTrick={jest.fn()}
      onClose={jest.fn()}
      {...props}
    />
  </QueryClientProvider>
);

const mockSession = (session: object | null, loading = false) =>
  jest.mocked(useSession).mockReturnValue({ session, loading } as never);
const mockInsert = (save: () => Promise<unknown>) => {
  const insert = jest.fn(() => ({ throwOnError: save }));
  mockFrom.mockReturnValue({ insert });
  return insert;
};
const signedIn = { user: { id: "user-1" } };
const settle = () => act(() => Promise.resolve());

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.mocked(useNextTrick).mockReturnValue(undefined);
  mockSession(null);
  mockProgress.mockReturnValue({ member: false });
  mockSteps.mockReturnValue([]);
});

test("scores unanswered problems as skipped", async () => {
  await render(resultsPage(["$5$", "$5$", "$6$"]));
  screen.getByText("50%");
  screen.getByText("2 right");
  screen.getByText("1 wrong, 1 skipped");
  screen.getByText("1:30 total");
  screen.getByText("about 30 seconds each");
});

test("a quiz without a clock says nothing of time, and its score counts", async () => {
  await render(resultsPage(["$5$", "$5$", "$5$", "$5$"], { timed: false }));
  await settle();
  screen.getByText("100%");
  expect(screen.queryByText(/total|second/)).toBeNull();
  expect(await getDeviceScores()).toEqual({ 7: 100 });
});

test("doesn't save results again when their page is loaded again", async () => {
  mockSession(signedIn);
  const insert = mockInsert(() => Promise.resolve());
  await render(resultsPage(["$5$", "$5$"], { isSaved: true }));
  screen.getByText("50%");
  expect(insert).not.toHaveBeenCalled();
});

test("copes with time running out before any answer", async () => {
  await render(resultsPage([], { time: 300, timeRanOut: true }));
  screen.getByText("0%");
  screen.getByText("Time ran out");
  screen.getByText("0 of 4 reached");
});

test("saves the result by itself for a signed-in user, only once", async () => {
  mockSession(signedIn);
  const insert = mockInsert(() => Promise.resolve());
  const answers = ["$5$", "$5$", "$5$", "$6$"];
  const view = await render(resultsPage(answers));
  await view.rerender(resultsPage([...answers]));

  expect(mockFrom).toHaveBeenCalledWith("scores");
  expect(insert).toHaveBeenCalledTimes(1);
  expect(insert).toHaveBeenCalledWith({
    user_id: "user-1",
    model_id: 7,
    type: "practice_quiz",
    result: {
      score: 75,
      correct: 3,
      total: 4,
      time: 90,
      problems,
      answers,
      times: [30, 30, 30, 30],
      timed: true,
    },
  });
});

test("saves once the session has loaded", async () => {
  mockSession(null, true);
  const insert = mockInsert(() => Promise.resolve());
  const view = await render(resultsPage(["$5$"]));
  expect(insert).not.toHaveBeenCalled();
  expect(screen.queryByText("Sign in")).toBeNull();
  mockSession(signedIn);
  await view.rerender(resultsPage(["$5$"]));
  expect(insert).toHaveBeenCalledTimes(1);
});

test.each<[string, string[], Partial<Props>]>([
  ["an untouched quiz", [], {}],
  ["a quiz with only empty answers", ["$$", "$\\frac{}{}$", ""], {}],
  ["practice", ["$5$"], { isPractice: true }],
])("does not save %s", async (_name, answers, props) => {
  mockSession(signedIn);
  const insert = mockInsert(() => Promise.resolve());
  await render(resultsPage(answers, props));
  expect(insert).not.toHaveBeenCalled();
});

test("a member's practice takes the trick off the list, whatever the score", async () => {
  mockSession(signedIn);
  mockProgress.mockReturnValue(undefined);
  const insert = mockInsert(() => Promise.resolve());
  const view = await render(resultsPage(["$6$"], { isPractice: true }));
  screen.getByText("Practice scores are not kept.");
  mockProgress.mockReturnValue({
    member: true,
    to_fix: [{ trick: "times_11" }],
  });
  await view.rerender(resultsPage(["$6$"], { isPractice: true }));
  await settle();
  expect(insert).toHaveBeenCalledTimes(1);
  expect(insert).toHaveBeenCalledWith({
    user_id: "user-1",
    model_id: 7,
    type: "practice",
    result: {},
  });
  // The list that arrives after saving no longer has it.
  mockProgress.mockReturnValue({ member: true, to_fix: [] });
  await view.rerender(resultsPage(["$6$"], { isPractice: true }));
  screen.getByText("This topic is off your list.");
});

test("lets the user try again when saving fails", async () => {
  mockSession(signedIn);
  const logged = jest.spyOn(console, "error").mockReturnValue(undefined);
  const insert = mockInsert(() => Promise.reject(new Error("offline")));
  await render(resultsPage(["$5$"]));
  await screen.findByText(/wasn’t saved/);

  insert.mockReturnValue({ throwOnError: () => Promise.resolve() });
  await fireEvent.press(screen.getByText("Try again"));
  await settle();
  expect(insert).toHaveBeenCalledTimes(2);
  expect(screen.queryByText(/wasn’t saved/)).toBeNull();
  logged.mockRestore();
});

test("asks a signed-out user to sign in instead of saving", async () => {
  const insert = mockInsert(() => Promise.resolve());
  await render(resultsPage(["$5$"]));
  await fireEvent.press(screen.getByText("Sign in"));
  expect(mockPush).toHaveBeenCalledWith("/profile");
  expect(insert).not.toHaveBeenCalled();
});

test("offers only the missed problems again after a good score", async () => {
  const onRedo = jest.fn();
  await render(resultsPage(["$5$", "$5$", "$5$", "$6$"], { onRedo }));
  await fireEvent.press(screen.getByText("Redo this one"));
  expect(onRedo).toHaveBeenCalledWith([problems[3]]);
});

test("shows how to work out a missed problem, when asked", async () => {
  const steps = [{ do: "Count on from 2.", math: ["$2 + 3 = 5$"] }];
  mockSteps.mockReturnValue([
    null,
    [
      { name: "Adding", steps },
      { name: "The regular way", steps: [{ do: "Know it.", math: [] }] },
    ],
  ]);
  await render(resultsPage(["$5$", "$6$", "$7$", "$5$"]));
  // Only the misses are asked for.
  expect(mockSteps).toHaveBeenCalledWith("times_11", [
    problems[1],
    problems[2],
  ]);
  expect(screen.queryByText("Count on from 2.")).toBeNull();
  // The first miss has no steps, so there is one button.
  await fireEvent.press(screen.getByText("Show the steps"));
  for (const text of ["Adding", "Count on from 2.", "The regular way"])
    screen.getByText(text);
  await fireEvent.press(screen.getByText("Hide the steps"));
  expect(screen.queryByText("Count on from 2.")).toBeNull();
});

test("opens one section at a time", async () => {
  const stepsOf = (text: string) => [
    { name: "", steps: [{ do: text, math: [] }] },
  ];
  mockSteps.mockReturnValue([stepsOf("First way."), stepsOf("Second way.")]);
  await render(resultsPage(["$5$", "$6$", "$7$", "$5$"]));
  await fireEvent.press(screen.getAllByText("Show the steps")[0]);
  screen.getByText("First way.");
  await fireEvent.press(screen.getByText("Show the steps"));
  expect(screen.queryByText("First way.")).toBeNull();
  screen.getByText("Second way.");
  await fireEvent.press(screen.getByText("2 right answers"));
  expect(screen.queryByText("Second way.")).toBeNull();
});

test("the device keeps the score only when signed out", async () => {
  await render(resultsPage(["$5$"]));
  await settle();
  expect(await getDeviceScores()).toEqual({ 7: 25 });

  await AsyncStorage.clear();
  mockSession(signedIn);
  mockInsert(() => Promise.resolve());
  const view = await render(resultsPage(["$5$"]));
  await settle();
  // Signing out here must not leave the account's score behind.
  mockSession(null);
  await view.rerender(resultsPage(["$5$"]));
  await settle();
  expect(await getDeviceScores()).toEqual({});
});

test.each<[string, string[], Partial<Props>]>([
  ["an untouched quiz", [], {}],
  ["practice", ["$5$"], { isPractice: true }],
])("the device does not keep %s", async (_name, answers, props) => {
  await render(resultsPage(answers, props));
  await settle();
  expect(await getDeviceScores()).toEqual({});
});

test("offers the next trick after a passed quiz, not otherwise", async () => {
  const next = { title: "Times 12" } as TrickSummary;
  jest.mocked(useNextTrick).mockReturnValue(next);
  const onNextTrick = jest.fn();
  const right = ["$5$", "$5$", "$5$", "$5$"];
  const view = await render(resultsPage(right, { onNextTrick }));
  await fireEvent.press(screen.getByText("Open"));
  expect(onNextTrick).toHaveBeenCalledWith(next);
  await view.rerender(resultsPage([...right.slice(1), "$6$"]));
  expect(screen.queryByText("Next: Times 12")).toBeNull();
  await view.rerender(resultsPage(right, { isPractice: true }));
  expect(screen.queryByText("Next: Times 12")).toBeNull();
});
