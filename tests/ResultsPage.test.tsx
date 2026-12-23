import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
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

const renderResults = (answers: string[], time = { seconds: 90 }) =>
  render(
    <ResultsPage
      model={model}
      problems={problems}
      answers={answers}
      time={Duration.fromObject(time)}
      onRetry={jest.fn()}
    />,
  );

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

test("saves the result for a signed-in user, only once", async () => {
  jest.mocked(useUser).mockReturnValue({ id: "user-1" } as never);
  const insert = mockInsert(() => Promise.resolve());
  const answers = ["$5$", "$5$", "$5$", "$6$"];
  await renderResults(answers);

  await fireEvent.press(screen.getByText("Save"));
  await screen.findByText("Your quiz results have been saved.");
  await fireEvent.press(screen.getByText("Save"));

  expect(mockFrom).toHaveBeenCalledWith("scores");
  expect(insert).toHaveBeenCalledTimes(1);
  expect(insert).toHaveBeenCalledWith({
    user_id: "user-1",
    model_id: 7,
    type: "practice_quiz",
    result: { score: 75, correct: 3, total: 4, time: 90, problems, answers },
  });
});

test("lets the user try again when saving fails", async () => {
  jest.mocked(useUser).mockReturnValue({ id: "user-1" } as never);
  const logged = jest.spyOn(console, "error").mockReturnValue(undefined);
  const insert = mockInsert(() => Promise.reject(new Error("offline")));
  await renderResults(["$5$"]);

  await fireEvent.press(screen.getByText("Save"));
  await waitFor(() => {
    expect(logged).toHaveBeenCalled();
  });
  await fireEvent.press(screen.getByText("Save"));
  await waitFor(() => {
    expect(insert).toHaveBeenCalledTimes(2);
  });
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
