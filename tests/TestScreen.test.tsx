import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { finishTest, saveTest, TournamentRefusal } from "~/api/tournaments";
import { TestScreen } from "~/components/screens/tournament/TestScreen";
import { makeProblem } from "./problems";

jest.mock("expo-haptics");
jest.mock("~/lib/clients", () => ({ supabase: {} }));
jest.mock("~/hooks/use-go-back", () => ({
  __esModule: true,
  default: () => jest.fn(),
}));
const mockRouter = { replace: jest.fn(), push: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
const mockSession = { session: { user: { id: "ann" } }, loading: false };
jest.mock("~/components/contexts/session", () => ({
  useSession: () => mockSession,
}));
jest.mock("~/api/tournaments", () => ({
  ...jest.requireActual<object>("~/api/tournaments"),
  saveTest: jest.fn(),
  finishTest: jest.fn(),
}));

const save = jest.mocked(saveTest);
const finish = jest.mocked(finishTest);
const RESULTS = "/tournament/results?entry=e1";

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  save.mockReset().mockResolvedValue({});
  finish.mockReset().mockResolvedValue({});
  mockRouter.replace.mockReset();
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const wait = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

const POINTS = { right: 5, wrong: -4, skipped: -4 };

const open = async (
  overrides: Partial<Parameters<typeof makeProblem>[0]> = {},
  answers: string[] = [],
) => {
  const questions = [1, 2, 3].map(() => {
    const { choices = null, ...problem } = makeProblem(overrides);
    return { ...problem, choices, estimate: false };
  });
  const start = () =>
    Promise.resolve({
      entry: "e1",
      milliseconds_left: 60_000,
      answers,
      seconds: [],
      points: POINTS,
      questions,
    });
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <TestScreen title="Competition" start={start} parent="/tournament" />
    </QueryClientProvider>,
  );
  await wait(0);
};
const type = (key: string) =>
  fireEvent(screen.getByRole("button", { name: key }), "touchStart");
const answer = async (key = "5") => {
  await type(key);
  await type("Enter");
  await wait(0);
};
const press = async (name: string | RegExp) => {
  await fireEvent.press(screen.getByRole("button", { name }));
  await wait(0);
};

test("sends the last answers by itself once the connection is back", async () => {
  await open();
  save.mockRejectedValueOnce(new Error("offline"));
  await answer();
  finish.mockRejectedValueOnce(new Error("offline"));
  await wait(61_000);
  screen.getByText(/were not sent yet/);
  expect(mockRouter.replace).not.toHaveBeenCalled();
  await wait(2500);
  expect(finish).toHaveBeenLastCalledWith("e1", { 0: "$5$" }, [0, 60, 0]);
  expect(mockRouter.replace).toHaveBeenCalledWith(RESULTS);
});

test("leads to the results when the test ended on another device", async () => {
  await open();
  save.mockRejectedValueOnce(new TournamentRefusal("This test is over", 409));
  await answer();
  expect(mockRouter.replace).toHaveBeenCalledWith(RESULTS);
});

test("shows the drawing of a question, with words for who can't see it", async () => {
  await open({
    format: "multiplechoice",
    choices: ["12", "24"],
    figure: {
      about: "A right triangle with legs of $6$ in and $8$ in.",
      items: [
        {
          type: "outline",
          points: [
            [0, 0],
            [8, 0],
            [0, 6],
          ],
        },
      ],
    },
  });
  expect(
    screen.getAllByLabelText("A right triangle with legs of 6 in and 8 in."),
  ).toHaveLength(3);
});

test("sends each answer once, and again only when it wasn't saved", async () => {
  await open();
  await answer("5");
  save.mockRejectedValueOnce(new Error("offline"));
  await answer("6");
  await answer("7");
  expect(finish).not.toHaveBeenCalled();
  expect(save.mock.calls.map(([, changes]) => changes)).toEqual([
    { 0: "$5$" },
    { 1: "$6$" },
    { 1: "$6$", 2: "$7$" },
  ]);
});

test("shows all questions, and ends only after asking", async () => {
  await open({}, ["", "$8$"]);
  expect(screen.getAllByText(/^\s*\*?\d\.$/)).toHaveLength(3);
  // The one with an answer has no box any more.
  expect(screen.getAllByTestId("answer-box")).toHaveLength(2);
  await press("Finish");
  screen.getByText("2 questions have no answer. Finish now?");
  await press("Keep Working");
  expect(finish).not.toHaveBeenCalled();
  // Answers the last one, and then the first, which was skipped.
  await answer();
  await answer();
  screen.getByText("Every question has an answer.");
  expect(finish).not.toHaveBeenCalled();
  await press("Finish Test");
  expect(finish).toHaveBeenCalledTimes(1);
});

test("saves a changed choice", async () => {
  await open({ format: "multiplechoice", choices: ["red", "blue"] });
  const choice = (name: string) => screen.getAllByRole("radio", { name })[1];
  await fireEvent.press(choice("A: red"));
  await wait(0);
  await fireEvent.press(choice("B: blue"));
  await wait(0);
  await fireEvent.press(choice("B: blue"));
  await wait(0);
  expect(save.mock.calls.map(([, changes]) => changes)).toEqual([
    { 1: "A" },
    { 1: "B" },
    { 1: "" },
  ]);
});

test("counts how long each question takes", async () => {
  await open();
  await wait(4000);
  await answer();
  await wait(9000);
  // Skips it, and answers the next one.
  await type("Skip");
  await wait(2000);
  await answer();
  expect(save).toHaveBeenLastCalledWith("e1", { 2: "$5$" }, [4, 9, 2]);
  // Back at the second one.
  await wait(3000);
  await press("Finish");
  await press("Finish Test");
  expect(finish).toHaveBeenLastCalledWith("e1", {}, [4, 12, 2]);
});
