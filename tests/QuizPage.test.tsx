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

const pressKeys = (keys: string) => {
  for (const key of keys) fireEvent(screen.getByText(key), "pressIn");
};
const submit = () => {
  fireEvent.press(screen.getByText("Submit"));
};

test("collects an answer for each problem, then finishes once", () => {
  const onFinish = jest.fn();
  render(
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
  pressKeys("12");
  submit();

  screen.getByText("2/2");
  screen.getByText("second");
  expect(onFinish).not.toHaveBeenCalled();
  pressKeys("7");
  submit();

  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(onFinish).toHaveBeenCalledWith(["$12$", "$7$"], "end");
});

test("submits the letter of the selected choice, or nothing", () => {
  const onFinish = jest.fn();
  const problem = makeProblem({
    format: "multiplechoice",
    choices: ["red", "blue"],
    answer: "B",
  });
  render(<QuizPage problems={[problem, problem]} onFinish={onFinish} />);

  fireEvent(screen.getByText("<b>B</b>&nbsp; blue"), "pressIn");
  submit();
  submit();

  expect(onFinish).toHaveBeenCalledWith(["B", ""], "end");
});

test("only offers the decimal point where an answer can use it", () => {
  const { rerender } = render(<QuizPage problems={[makeProblem()]} />);
  expect(screen.getByText(".")).toBeDisabled();
  rerender(<QuizPage problems={[makeProblem({ format: "money" })]} />);
  expect(screen.getByText(".")).toBeEnabled();
});

test("hands over the answers so far when time runs out", () => {
  const onFinish = jest.fn();
  render(
    <QuizPage
      problems={[makeProblem(), makeProblem()]}
      endTime={DateTime.now().plus({ seconds: 5 })}
      onFinish={onFinish}
    />,
  );
  pressKeys("5");
  submit();
  act(() => {
    jest.advanceTimersByTime(4000);
  });
  expect(onFinish).not.toHaveBeenCalled();
  act(() => {
    jest.advanceTimersByTime(3000);
  });
  expect(onFinish).toHaveBeenCalledWith(["$5$"], "time");
});
