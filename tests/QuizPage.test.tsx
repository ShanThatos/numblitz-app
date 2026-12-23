import { act, fireEvent, render, screen } from "@testing-library/react-native";
import QuizPage from "~/components/screens/quiz/QuizPage";
import { DateTime } from "luxon";
import { makeProblem } from "./problems";

jest.mock("expo-haptics");
jest.mock("~/components/screens/quiz/hooks/use-reset-go-back", () => ({
  __esModule: true,
  default: () => jest.fn(),
}));
jest.mock("~/components/views/katex", () => {
  const { Text } =
    jest.requireActual<typeof import("react-native")>("react-native");
  return {
    KatexWebView: ({ source }: { source: string }) => <Text>{source}</Text>,
  };
});

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, "log").mockImplementation(() => undefined);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const pressKeys = async (keys: string) => {
  for (const key of keys) await fireEvent(screen.getByText(key), "pressIn");
};
const submit = async () => {
  await fireEvent.press(screen.getByText("Submit"));
};

test("collects an answer for each problem, then finishes once", async () => {
  const onFinish = jest.fn();
  await render(
    <QuizPage
      problems={[
        makeProblem({ question: "first" }),
        makeProblem({ question: "second" }),
      ]}
      onFinish={onFinish}
    />,
  );

  screen.getByText("1/2");
  screen.getByText("first");
  await pressKeys("12");
  await submit();

  screen.getByText("2/2");
  screen.getByText("second");
  expect(onFinish).not.toHaveBeenCalled();
  await pressKeys("7");
  await submit();

  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(onFinish).toHaveBeenCalledWith(["$12$", "$7$"], "end");
});

test("submits the letter of the selected choice, or nothing", async () => {
  const onFinish = jest.fn();
  const problem = makeProblem({
    format: "multiplechoice",
    choices: ["red", "blue"],
    answer: "B",
  });
  await render(<QuizPage problems={[problem, problem]} onFinish={onFinish} />);

  await fireEvent(screen.getByText("<b>B</b>&nbsp; blue"), "pressIn");
  await submit();
  await submit();

  expect(onFinish).toHaveBeenCalledWith(["B", ""], "end");
});

test("only offers the decimal point where an answer can use it", async () => {
  const { rerender } = await render(<QuizPage problems={[makeProblem()]} />);
  expect(screen.getByText(".").parent).toBeDisabled();
  await rerender(<QuizPage problems={[makeProblem({ format: "money" })]} />);
  expect(screen.getByText(".").parent).toBeEnabled();
});

test("hands over the answers so far when time runs out", async () => {
  const onFinish = jest.fn();
  await render(
    <QuizPage
      problems={[makeProblem(), makeProblem()]}
      endTime={DateTime.now().plus({ seconds: 5 })}
      onFinish={onFinish}
    />,
  );
  await pressKeys("5");
  await submit();
  await act(() => {
    jest.advanceTimersByTime(4000);
  });
  expect(onFinish).not.toHaveBeenCalled();
  await act(() => {
    jest.advanceTimersByTime(3000);
  });
  expect(onFinish).toHaveBeenCalledWith(["$5$"], "time");
});

test("ignores presses on the disabled decimal point", async () => {
  const onFinish = jest.fn();
  await render(<QuizPage problems={[makeProblem()]} onFinish={onFinish} />);
  await pressKeys("4.2");
  await submit();
  expect(onFinish).toHaveBeenCalledWith(["$42$"], "end");
});
