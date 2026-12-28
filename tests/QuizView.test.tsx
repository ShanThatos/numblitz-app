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
  await fireEvent.press(screen.getByText("Skip"));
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

test("keeps a direction that was chosen for the rest of the quiz", async () => {
  const onFinish = await open([makeProblem(), makeProblem()], {
    typing: { "*": "right-to-left" },
  });
  await press("Typing from right to left");
  await type("321");
  await enter();
  await type("321");
  await enter();
  expect(onFinish).toHaveBeenCalledWith(
    expect.objectContaining({ answers: ["$321$", "$321$"] }),
  );
});

test("holding backspace clears the answer, a short press takes one digit", async () => {
  const onFinish = await open([makeProblem(), makeProblem()]);
  const release = () =>
    fireEvent(screen.getByRole("button", { name: "Backspace" }), "pressOut");
  const wait = () =>
    act(() => {
      jest.advanceTimersByTime(600);
    });
  await type("321");
  await press("Backspace");
  await release();
  await wait();
  await enter();
  await type("321");
  await press("Backspace");
  await wait();
  await release();
  await type("4");
  await enter();
  expect(onFinish).toHaveBeenCalledWith(
    expect.objectContaining({ answers: ["$32$", "$4$"] }),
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

test("a quiz without a clock shows none and checks nothing", async () => {
  const onFinish = await open([makeProblem()], { endsAt: undefined });
  expect(screen.queryByRole("timer")).toBeNull();
  expect(screen.queryByText("Practice")).toBeNull();
  await act(() => {
    jest.advanceTimersByTime(600_000);
  });
  expect(onFinish).not.toHaveBeenCalled();
  await type("5");
  await enter();
  expect(onFinish).toHaveBeenCalledWith(
    expect.objectContaining({ answers: ["$5$"], reason: "end" }),
  );
});

test("practice checks each answer and has no clock", async () => {
  const onFinish = await open([makeProblem(), makeProblem()], {
    endsAt: undefined,
    isPractice: true,
  });
  screen.getByText("Practice");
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

test("money has its sign in front, and needs its cents", async () => {
  const onFinish = await open(
    [makeProblem({ format: "money", answer: "$24.00$" })],
    { endsAt: undefined, isPractice: true },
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
