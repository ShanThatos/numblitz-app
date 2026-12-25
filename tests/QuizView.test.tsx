import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { MathProblem } from "~/api/types";
import QuizView from "~/components/screens/quiz/QuizView";
import { makeProblem } from "./problems";

jest.mock("expo-haptics");

const NOW = 1_800_000_000_000;
beforeEach(() => jest.useFakeTimers({ now: NOW }));
afterEach(() => jest.useRealTimers());

const press = (label: string) =>
  fireEvent(screen.getByRole("button", { name: label }), "pressIn");
const type = async (digits: string) => {
  for (const digit of digits) await press(digit);
};
const enter = () => press("Enter");

const open = async (
  problems: MathProblem[],
  props: Partial<React.ComponentProps<typeof QuizView>> = {},
) => {
  const onFinish = jest.fn();
  await render(
    <QuizView
      title="Times 11"
      problems={problems}
      typing={{}}
      endsAt={NOW + 60_000}
      onFinish={onFinish}
      onLeave={jest.fn()}
      {...props}
    />,
  );
  return onFinish;
};

test("collects an answer for each problem, then finishes once", async () => {
  const onFinish = await open([
    makeProblem({ question: "first" }),
    makeProblem({ question: "second" }),
  ]);
  screen.getByText("1 of 2");
  screen.getByText("first");
  await type("12");
  await enter();

  screen.getByText("2 of 2");
  screen.getByText("second");
  expect(onFinish).not.toHaveBeenCalled();
  await type("7");
  await enter();
  await act(() => {
    jest.advanceTimersByTime(120_000);
  });

  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(onFinish).toHaveBeenCalledWith(
    expect.objectContaining({ answers: ["$12$", "$7$"], reason: "end" }),
  );
});

test("submits the letter of the selected choice, or nothing", async () => {
  const problem = makeProblem({
    format: "multiplechoice",
    choices: ["red", "blue"],
    answer: "B",
  });
  const onFinish = await open([problem, problem]);
  await fireEvent(screen.getAllByRole("radio")[1], "pressIn");
  await fireEvent.press(screen.getByText("Enter"));
  await fireEvent.press(screen.getByText("Enter"));
  expect(onFinish).toHaveBeenCalledWith(
    expect.objectContaining({ answers: ["B", ""] }),
  );
});

test("shows only the keys that an answer can use", async () => {
  const point = () => screen.queryByLabelText("Decimal point");
  const nextBox = () => screen.queryByLabelText("Next box");
  await open([
    makeProblem(),
    makeProblem({ format: "money" }),
    makeProblem({ format: "mixed" }),
  ]);
  expect([point(), nextBox()]).toEqual([null, null]);
  await enter();
  expect(point()).not.toBeNull();
  await enter();
  expect(point()).toBeNull();
  expect(nextBox()).not.toBeNull();
  expect(screen.getAllByTestId("answer-box")).toHaveLength(3);
});

test("lets the learner pick the form when the question names none", async () => {
  const open3 = makeProblem({
    answer: "$\\frac{5}{2}$",
    format: "fraction",
    any_form: true,
  });
  const onFinish = await open([open3, open3, open3, makeProblem()]);
  const pick = (name: string) =>
    fireEvent(screen.getByRole("radio", { name }), "pressIn");
  expect(screen.getAllByTestId("answer-box")).toHaveLength(1);
  await type("2");
  await press("Decimal point");
  await type("5");
  await enter();

  await type("5");
  await pick("Fraction");
  await type("2");
  await enter();

  expect(screen.getAllByTestId("answer-box")).toHaveLength(1);
  await type("2");
  await pick("Mixed number");
  await type("1");
  await press("Next box");
  await type("2");
  await enter();

  expect(screen.queryByRole("radio")).toBeNull();
  await enter();
  expect(onFinish).toHaveBeenCalledWith(
    expect.objectContaining({
      answers: ["$2.5$", "$\\frac{5}{2}$", "$2\\frac{1}{2}$", "$$"],
    }),
  );
});

test("types from right to left where the trick works that way", async () => {
  const onFinish = await open([makeProblem({ name: "back" }), makeProblem()], {
    typing: { back: "right-to-left" },
  });
  await type("321");
  await enter();
  await type("321");
  await enter();
  expect(onFinish).toHaveBeenCalledWith(
    expect.objectContaining({ answers: ["$123$", "$321$"] }),
  );
});

test("hands over the answers so far when time runs out", async () => {
  const onFinish = await open([makeProblem(), makeProblem()]);
  await type("5");
  await enter();
  await act(() => {
    jest.advanceTimersByTime(59_000);
  });
  expect(onFinish).not.toHaveBeenCalled();
  await act(() => {
    jest.advanceTimersByTime(3000);
  });
  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(onFinish).toHaveBeenCalledWith(
    expect.objectContaining({ answers: ["$5$"], reason: "time" }),
  );
});

test("practice checks each answer and has no clock", async () => {
  const onFinish = await open([makeProblem(), makeProblem()], {
    endsAt: undefined,
  });
  screen.getByText("No clock");
  await type("5");
  await enter();
  screen.getByText("Right");
  await fireEvent.press(screen.getByText("Next"));

  await type("6");
  await enter();
  screen.getByText("The answer is");
  expect(onFinish).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Finish"));
  expect(onFinish).toHaveBeenCalledTimes(1);
});

test("goes on after earlier answers, and tells about each new one", async () => {
  const onAnswer = jest.fn();
  const onFinish = await open(
    [
      makeProblem({ question: "first" }),
      makeProblem({ question: "second", name: "guess" }),
      makeProblem({ question: "third" }),
    ],
    { firstAnswers: ["$1$"], onAnswer, notes: { guess: "Estimate." } },
  );
  screen.getByText("2 of 3");
  screen.getByText("Estimate.");
  expect(onAnswer).not.toHaveBeenCalled();
  await type("7");
  await enter();
  expect(onAnswer).toHaveBeenLastCalledWith(["$1$", "$7$"]);
  expect(screen.queryByText("Estimate.")).toBeNull();
  await enter();
  expect(onAnswer).toHaveBeenCalledTimes(2);
  expect(onFinish).toHaveBeenCalledTimes(1);
});

test("money has its sign in front, and needs its cents", async () => {
  const onFinish = await open(
    [makeProblem({ format: "money", answer: "$24.00$" })],
    { endsAt: undefined },
  );
  screen.getByText("$");
  await type("24");
  await enter();
  screen.getByText("The answer is");
  await fireEvent.press(screen.getByText("Finish"));
  expect(onFinish).toHaveBeenCalledWith(
    expect.objectContaining({ answers: ["$24$"] }),
  );
});
