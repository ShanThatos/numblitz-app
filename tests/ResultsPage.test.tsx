import { fireEvent, render, screen } from "@testing-library/react-native";
import { useUser } from "~/components/contexts/session";
import ResultsPage from "~/components/screens/quiz/ResultsPage";
import { Tables } from "~/lib/database.types";
import { Duration } from "luxon";
import { makeProblem } from "./problems";

const mockFrom = jest.fn();
jest.mock("~/lib/clients", () => ({
  supabase: { from: (table: string) => mockFrom(table) as unknown },
}));
jest.mock("~/components/contexts/session", () => ({ useUser: jest.fn() }));
jest.mock("~/components/views/katex", () => ({ KatexWebView: () => null }));
jest.mock("~/components/screens/quiz/hooks/use-reset-go-back", () => ({
  __esModule: true,
  default: () => jest.fn(),
}));
jest.mock("~/components/ui/dialog", () => {
  const { Text } =
    jest.requireActual<typeof import("react-native")>("react-native");
  const Show = ({ children }: { children: React.ReactNode }) => children;
  return {
    Dialog: ({
      open,
      children,
    }: {
      open: boolean;
      children: React.ReactNode;
    }) => (open ? children : null),
    DialogClose: Show,
    DialogContent: Show,
    DialogDescription: Text,
    DialogFooter: Show,
    DialogHeader: Show,
    DialogTitle: Text,
  };
});

const model = {
  id: 7,
  display_name: "Multiplying by 11\nTwo digits",
} as Tables<"mathgen_models_view">;
const problems = [1, 2, 3, 4].map(() => makeProblem());

const resultsPage = (answers: string[], time = { seconds: 90 }) => (
  <ResultsPage
    model={model}
    problems={problems}
    answers={answers}
    time={Duration.fromObject(time)}
    onRetry={jest.fn()}
  />
);
const renderResults = (answers: string[], time?: { seconds: number }) =>
  render(resultsPage(answers, time));

const mockInsert = (save: () => Promise<unknown>) => {
  const insert = jest.fn(() => ({ throwOnError: save }));
  mockFrom.mockReturnValue({ insert });
  return insert;
};

test("scores unanswered problems as wrong", async () => {
  await renderResults(["$5$", "$5$", "$6$"]);
  screen.getByText("50%");
  screen.getByText("2/4");
  screen.getByText("1 mins 30s");
  screen.getByText("30.0s");
});

test("shows a zero average when time ran out before any answer", async () => {
  await renderResults([], { seconds: 300 });
  screen.getByText("0%");
  screen.getByText("0.0s");
});

const signIn = () =>
  jest.mocked(useUser).mockImplementation(() => ({ id: "user-1" }) as never);

test("counts an equivalent answer as correct", async () => {
  await renderResults(["$05$", "$5.0$", "$6$"]);
  screen.getByText("2/4");
});

test("saves the result by itself for a signed-in user, only once", async () => {
  signIn();
  const insert = mockInsert(() => Promise.resolve());
  const answers = ["$5$", "$5$", "$5$", "$6$"];
  const view = await renderResults(answers);

  await screen.findByText("Saved");
  await fireEvent.press(screen.getByText("Saved"));
  await view.rerender(resultsPage([...answers]));

  expect(mockFrom).toHaveBeenCalledWith("scores");
  expect(insert).toHaveBeenCalledTimes(1);
  expect(insert).toHaveBeenCalledWith({
    user_id: "user-1",
    model_id: 7,
    type: "practice_quiz",
    result: { score: 75, correct: 3, total: 4, time: 90, problems, answers },
  });
});

test("saves once the session has loaded", async () => {
  jest.mocked(useUser).mockReturnValue(undefined);
  const insert = mockInsert(() => Promise.resolve());
  const view = await renderResults(["$5$"]);
  expect(insert).not.toHaveBeenCalled();
  signIn();
  await view.rerender(resultsPage(["$5$"]));
  await screen.findByText("Saved");
  expect(insert).toHaveBeenCalledTimes(1);
});

test.each([[[]], [["$$", "$\\frac{}{}$", ""]]])(
  "leaves saving an unanswered quiz to the user: %j",
  async (answers) => {
    signIn();
    const insert = mockInsert(() => Promise.resolve());
    await renderResults(answers);
    expect(insert).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText("Save"));
    await screen.findByText("Saved");
    expect(insert).toHaveBeenCalledTimes(1);
  },
);

test("lets the user try again when saving fails", async () => {
  signIn();
  const logged = jest.spyOn(console, "error").mockReturnValue(undefined);
  const insert = mockInsert(() => Promise.reject(new Error("offline")));
  await renderResults(["$5$"]);

  await screen.findByText(/could not be saved/);
  expect(insert).toHaveBeenCalledTimes(1);
  insert.mockReturnValue({ throwOnError: () => Promise.resolve() });
  await fireEvent.press(screen.getByText("Try again"));
  await screen.findByText("Saved");
  expect(insert).toHaveBeenCalledTimes(2);
  expect(screen.queryByText(/could not be saved/)).toBeNull();
  logged.mockRestore();
});

test("asks a signed-out user to sign in instead of saving", async () => {
  jest.mocked(useUser).mockReturnValue(undefined);
  const insert = mockInsert(() => Promise.resolve());
  await renderResults(["$5$"]);
  await fireEvent.press(screen.getByText("Save"));
  screen.getByText("Sign in on the home page to save your progress.");
  expect(insert).not.toHaveBeenCalled();
});
