import { fireEvent, render, screen } from "@testing-library/react-native";
import { MathProblem } from "~/api/types";
import PracticeView from "~/components/screens/practice/PracticeView";
import {
  PracticeEvent,
  practiceReducer,
  PracticeState,
  startPractice,
} from "~/lib/quiz/practice";
import { makeProblem } from "./problems";

jest.mock("expo-haptics");
jest.mock("expo-router", () => ({
  useFocusEffect: jest.fn(),
  useNavigation: () => ({}),
}));
const mockSteps = jest.fn();
jest.mock("~/api/steps", () => ({
  useSolutions: (...args: unknown[]) => mockSteps(...args) as unknown,
}));

const named = (question: string, name = "a") => makeProblem({ question, name });
const start = (problems: MathProblem[]) => startPractice(problems, () => false);
const play = (state: PracticeState, ...events: PracticeEvent[]) =>
  events.reduce(practiceReducer, state);
const enter: PracticeEvent = { type: "enter" };
const typed = (value: string): PracticeEvent => ({
  type: "input",
  event: { type: "digit", value },
});
const right = [typed("5"), enter];
const wrong = [typed("6"), enter];
const questions = ({ queue }: PracticeState) => queue.map((x) => x.question);

test("a miss gives another try, then shows the answer", () => {
  let state = play(start([named("1"), named("2")]), ...right, enter);
  expect(state).toMatchObject({ streak: 1, solved: 1, phase: "typing" });
  state = play(state, ...wrong);
  expect(state).toMatchObject({ streak: 0, phase: "typing", missed: "$6$" });
  expect(play(state, ...right)).toMatchObject({
    streak: 0,
    solved: 2,
    phase: "right",
  });
  expect(play(state, ...wrong)).toMatchObject({ solved: 1, phase: "shown" });
});

test("asking for help ends the streak, and nothing typed doesn't", () => {
  const state = play(start([named("1"), named("2")]), ...right, enter);
  expect(play(state, enter)).toEqual(state);
  expect(play(state, { type: "show" })).toMatchObject({
    streak: 0,
    phase: "shown",
  });
});

test("one of the same kind comes back after two others", () => {
  const problems = [
    named("1", "a"),
    named("2", "b"),
    named("3", "b"),
    named("4", "b"),
    named("5", "a"),
  ];
  const show: PracticeEvent = { type: "show" };
  expect(questions(play(start(problems), show, enter))).toEqual([
    "2",
    "3",
    "5",
    "4",
  ]);
  expect(questions(play(start(problems), ...wrong, ...right, enter))).toEqual([
    "2",
    "3",
    "5",
    "4",
  ]);
  // None of its kind is left, so the problem itself comes back.
  expect(questions(play(start(problems.slice(0, 4)), show, enter))).toEqual([
    "2",
    "3",
    "1",
    "4",
  ]);
  expect(questions(play(start(problems), ...right, enter))).toEqual([
    "2",
    "3",
    "4",
    "5",
  ]);
});

test("goes on when more problems arrive after the last one", () => {
  const empty = play(start([named("1")]), ...right, enter);
  expect(empty.queue).toEqual([]);
  const more = play(empty, { type: "more", problems: [named("2")] }, ...right);
  expect(more).toMatchObject({ streak: 2, phase: "right" });
});

test("with two choices there is no second try", () => {
  const problem = makeProblem({
    format: "multiplechoice",
    choices: ["yes", "no"],
    answer: "A",
  });
  expect(
    play(start([problem]), { type: "choose", letter: "B" }, enter).phase,
  ).toBe("shown");
});

const press = (label: string) =>
  fireEvent(screen.getByRole("button", { name: label }), "touchStart");
const open = async (problems: MathProblem[]) => {
  const props = {
    getMore: jest.fn(() => Promise.resolve(null)),
    onSolved: jest.fn(),
    onQuiz: jest.fn(),
    onLeave: jest.fn(),
  };
  await render(
    <PracticeView
      title="Times 11"
      trick="times_11"
      problems={problems}
      typing={{}}
      {...props}
    />,
  );
  return props;
};

test("says so at five in a row, and can be left at any time", async () => {
  mockSteps.mockReturnValue([]);
  const props = await open(Array.from({ length: 8 }, () => makeProblem()));
  await fireEvent.press(screen.getByText("Done"));
  expect(props.onLeave).toHaveBeenCalledTimes(1);
  for (let i = 1; i <= 5; i++) {
    expect(screen.queryByText("Take the Quiz")).toBeNull();
    await press("5");
    await press("Check");
    if (i < 5) await press("Next");
  }
  expect(props.onSolved).toHaveBeenLastCalledWith(5);
  screen.getByText("You’re ready for the quiz.");
  await fireEvent.press(screen.getByText("Take the Quiz"));
  expect(props.onQuiz).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByText("Keep Practicing"));
  expect(screen.queryByText("You’re ready for the quiz.")).toBeNull();
  expect(props.getMore).toHaveBeenCalled();
});

test("shows the steps, or only the answer where there are none", async () => {
  mockSteps.mockReturnValue([
    [{ name: "Times 11", steps: [{ do: "Add them", math: [] }] }],
  ]);
  await open([makeProblem()]);
  await fireEvent.press(screen.getByText("Show Me How"));
  screen.getByText("The answer is");
  screen.getByText("Add them");
});

test("plain schoolwork offers its answer", async () => {
  mockSteps.mockReturnValue([null]);
  await open([makeProblem()]);
  await fireEvent.press(screen.getByText("Show the Answer"));
  screen.getByText("The answer is");
});
