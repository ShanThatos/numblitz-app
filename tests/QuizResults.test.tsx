import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useNextTrick } from "~/api/nextTrick";
import { useScoreUser } from "~/api/parent";
import { TrickSummary } from "~/api/tricks";
import QuizResults from "~/components/screens/results/QuizResults";
import { ACCOUNT } from "~/lib/account";
import { getDeviceScores } from "~/lib/quiz/deviceScores";
import { makeProblem } from "./problems";

const mockFrom = jest.fn();
jest.mock("~/lib/clients", () => ({
  supabase: { from: (table: string) => mockFrom(table) as unknown },
}));
jest.mock("~/api/parent", () => ({ useScoreUser: jest.fn() }));
jest.mock("~/api/nextTrick", () => ({ useNextTrick: jest.fn() }));
const mockSteps = jest.fn();
jest.mock("~/api/steps", () => ({
  useSolutions: (...args: unknown[]) => mockSteps(...args) as unknown,
}));
const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));

const problems = [1, 2, 3, 4].map(() => makeProblem());
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: Infinity } },
});
type Props = React.ComponentProps<typeof QuizResults>;

const resultsPage = (answers: string[], props: Partial<Props> = {}) => (
  <QueryClientProvider client={client}>
    <QuizResults
      trick={{ id: 7, name: "times_11", title: "Times 11" }}
      startedAt={Date.parse("2027-01-02T12:00:00Z")}
      problems={problems}
      answers={answers}
      times={answers.map(() => 30)}
      time={90}
      timeRanOut={false}
      timed
      isNew={false}
      isSaved={false}
      onSaved={jest.fn()}
      onPractice={jest.fn()}
      onNew={jest.fn()}
      onSeeTrick={jest.fn()}
      onNextTrick={jest.fn()}
      onClose={jest.fn()}
      {...props}
    />
  </QueryClientProvider>
);

const mockSession = (
  session: { user: { id: string } } | null,
  loading = false,
  isWaiting = false,
) =>
  jest.mocked(useScoreUser).mockReturnValue({
    userId: isWaiting ? undefined : session?.user.id,
    isWaiting,
    loading,
  });
const mockInsert = (save: () => Promise<unknown>) => {
  const insert = jest.fn(save);
  mockFrom.mockReturnValue({ insert });
  return insert;
};
const signedIn = { user: { id: "user-1" } };
const settle = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 20)));

beforeEach(async () => {
  client.clear();
  await AsyncStorage.clear();
  jest.mocked(useNextTrick).mockReturnValue(undefined);
  mockSession(null);
  mockSteps.mockReturnValue([]);
});

test("scores unanswered problems as skipped", async () => {
  await render(resultsPage(["$5$", "$5$", "$6$"]));
  screen.getByText("50%");
  screen.getByText("2 right");
  screen.getByText("1 wrong, 1 skipped");
  screen.getByText("1:30 Total");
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
  const insert = mockInsert(() => Promise.resolve({ error: null }));
  await render(resultsPage(["$5$", "$5$"], { isSaved: true }));
  screen.getByText("50%");
  expect(insert).not.toHaveBeenCalled();
});

test("copes with time running out before any answer", async () => {
  await render(resultsPage([], { time: 300, timeRanOut: true }));
  screen.getByText("0%");
  screen.getByText("Time Ran Out");
  screen.getByText("0 of 4 reached");
});

test("saves the result by itself for a signed-in user, only once", async () => {
  mockSession(signedIn);
  const insert = mockInsert(() => Promise.resolve({ error: null }));
  const answers = ["$5$", "$5$", "$5$", "$6$"];
  const view = await render(resultsPage(answers));
  await view.rerender(resultsPage([...answers]));
  await settle();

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
    started_at: "2027-01-02T12:00:00.000Z",
  });
});

test("saves once the session has loaded", async () => {
  mockSession(null, true);
  const insert = mockInsert(() => Promise.resolve({ error: null }));
  const view = await render(resultsPage(["$5$"]));
  expect(insert).not.toHaveBeenCalled();
  expect(screen.queryByText("Sign In")).toBeNull();
  mockSession(signedIn);
  await view.rerender(resultsPage(["$5$"]));
  await settle();
  expect(insert).toHaveBeenCalledTimes(1);
});

test.each<[string, string[], Partial<Props>]>([
  ["an untouched quiz", [], {}],
  ["a quiz with only empty answers", ["$$", "$\\frac{}{}$", ""], {}],
])("does not save %s", async (_name, answers, props) => {
  mockSession(signedIn);
  const insert = mockInsert(() => Promise.resolve({ error: null }));
  await render(resultsPage(answers, props));
  expect(insert).not.toHaveBeenCalled();
});

test("keeps a score that could not be saved until the account has it", async () => {
  mockSession(signedIn);
  const insert = mockInsert(() => Promise.reject(new Error("offline")));
  const view = await render(resultsPage(["$5$"]));
  await screen.findByText(/isn’t in your account yet/);
  await view.unmount();
  expect(await AsyncStorage.getItem("scores-to-save")).toContain("user-1");

  insert.mockReset().mockResolvedValue({ error: null });
  await client.resetQueries();
  await render(resultsPage(["$5$", "$5$"], { isSaved: true }));
  await settle();
  expect(insert).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/isn’t in your account yet/)).toBeNull();
  expect(await AsyncStorage.getItem("scores-to-save")).toBeNull();
});

test("a score that arrived without an answer counts as saved", async () => {
  mockSession(signedIn);
  mockInsert(() => Promise.resolve({ error: { code: "23505" } }));
  await render(resultsPage(["$5$"]));
  await settle();
  expect(screen.queryByText(/isn’t in your account yet/)).toBeNull();
  expect(await AsyncStorage.getItem("scores-to-save")).toBeNull();
});

test("asks a signed-out user to sign in instead of saving", async () => {
  const insert = mockInsert(() => Promise.resolve({ error: null }));
  await render(resultsPage(["$5$"]));
  await fireEvent.press(screen.getByText("Sign In"));
  expect(mockPush).toHaveBeenCalledWith(ACCOUNT);
  expect(insert).not.toHaveBeenCalled();
});

test("saves nothing in a new account until a parent agrees", async () => {
  mockSession(signedIn, false, true);
  const insert = mockInsert(() => Promise.resolve({ error: null }));
  await render(resultsPage(["$5$"]));
  await settle();
  expect(insert).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem("best-scores")).not.toBeNull();
  await fireEvent.press(screen.getByText("Ask a Parent"));
  expect(mockPush).toHaveBeenLastCalledWith("/parent/ask");
});

test("offers only the missed problems again after a good score", async () => {
  const onPractice = jest.fn();
  await render(resultsPage(["$5$", "$5$", "$5$", "$6$"], { onPractice }));
  await fireEvent.press(screen.getByText("Practice This One"));
  expect(onPractice).toHaveBeenCalledWith([problems[3]]);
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
  expect(mockSteps).toHaveBeenCalledWith("times_11", [
    problems[1],
    problems[2],
  ]);
  expect(screen.queryByText("Count on from 2.")).toBeNull();
  await fireEvent.press(screen.getByText("Show the Steps"));
  for (const text of ["Adding", "Count on from 2.", "The regular way"])
    screen.getByText(text);
  await fireEvent.press(screen.getByText("Hide the Steps"));
  expect(screen.queryByText("Count on from 2.")).toBeNull();
});

test("opens one section at a time", async () => {
  const stepsOf = (text: string) => [
    { name: "", steps: [{ do: text, math: [] }] },
  ];
  mockSteps.mockReturnValue([stepsOf("First way."), stepsOf("Second way.")]);
  await render(resultsPage(["$5$", "$6$", "$7$", "$5$"]));
  await fireEvent.press(screen.getAllByText("Show the Steps")[0]);
  screen.getByText("First way.");
  await fireEvent.press(screen.getByText("Show the Steps"));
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
  mockInsert(() => Promise.resolve({ error: null }));
  const view = await render(resultsPage(["$5$"]));
  await settle();
  mockSession(null);
  await view.rerender(resultsPage(["$5$"]));
  await settle();
  expect(await getDeviceScores()).toEqual({});
});

test.each<[string, string[], Partial<Props>]>([["an untouched quiz", [], {}]])(
  "the device does not keep %s",
  async (_name, answers, props) => {
    await render(resultsPage(answers, props));
    await settle();
    expect(await getDeviceScores()).toEqual({});
  },
);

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
});
