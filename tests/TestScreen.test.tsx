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

const open = async () => {
  const questions = [1, 2, 3].map(() => ({
    ...makeProblem(),
    choices: null,
    estimate: false,
  }));
  const start = () =>
    Promise.resolve({
      entry: "e1",
      milliseconds_left: 60_000,
      answers: [],
      questions,
    });
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <TestScreen title="Competition" start={start} parent="/tournament" />
    </QueryClientProvider>,
  );
  await wait(0);
};
const answer = async () => {
  await fireEvent(screen.getByRole("button", { name: "5" }), "pressIn");
  await fireEvent(screen.getByRole("button", { name: "Enter" }), "pressIn");
  await wait(0);
};

test("sends the last answers by itself once the connection is back", async () => {
  await open();
  await answer();
  finish.mockRejectedValueOnce(new Error("offline"));
  await wait(61_000);
  screen.getByText(/were not sent yet/);
  expect(mockRouter.replace).not.toHaveBeenCalled();
  await wait(2500);
  expect(finish).toHaveBeenLastCalledWith("e1", ["$5$"]);
  expect(mockRouter.replace).toHaveBeenCalledWith(RESULTS);
});

test("leads to the results when the test ended on another device", async () => {
  await open();
  save.mockRejectedValueOnce(new TournamentRefusal("This test is over", 409));
  await answer();
  expect(mockRouter.replace).toHaveBeenCalledWith(RESULTS);
});

test("goes on when an answer can't be saved", async () => {
  await open();
  save.mockRejectedValueOnce(new Error("offline"));
  await answer();
  save.mockRejectedValueOnce(new TournamentRefusal("Sign in first", 401));
  await answer();
  screen.getByText("3 of 3");
  expect(finish).not.toHaveBeenCalled();
  expect(save).toHaveBeenLastCalledWith("e1", ["$5$", "$5$"]);
});
