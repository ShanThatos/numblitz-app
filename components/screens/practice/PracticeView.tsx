import { useEffect, useEffectEvent, useReducer, useRef } from "react";
import { useSolutions } from "~/api/steps";
import { Typing } from "~/api/tricks";
import { MathProblem } from "~/api/types";
import { FigureView } from "~/components/math/FigureView";
import { ProblemText } from "~/components/math/ProblemText";
import { AnswerBoxes } from "~/components/screens/quiz/AnswerBoxes";
import { Choices } from "~/components/screens/quiz/Choices";
import {
  Hint,
  KeyHints,
  typingHints,
} from "~/components/screens/quiz/KeyHints";
import { Keypad } from "~/components/screens/quiz/Keypad";
import { written } from "~/components/screens/results/Review";
import { Solutions } from "~/components/screens/results/WorkedSteps";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { Appear, SlideAway, SlideIn } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import useKeyPresses from "~/hooks/use-key-presses";
import useQuestionSize from "~/hooks/use-question-size";
import useStatusBar from "~/hooks/use-status-bar";
import { rangeText } from "~/lib/answers";
import { useBusy } from "~/lib/busy";
import {
  practiceReducer,
  PracticeState,
  READY_STREAK,
  startPractice,
} from "~/lib/quiz/practice";
import { cn } from "~/lib/utils";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** More are asked for before the last ones come up. */
const FEW_LEFT = 5;

const Streak = ({ streak }: { streak: number }) => {
  return (
    <View className="flex-row items-center gap-2.5">
      <View className="flex-row gap-1.5" aria-hidden>
        {Array.from({ length: READY_STREAK }, (_, i) => (
          <View key={i} className="size-[12px] rounded-full bg-pale">
            {i < streak && (
              <Appear from="pop" className="size-full rounded-full bg-coral" />
            )}
          </View>
        ))}
      </View>
      <Appear
        key={streak}
        when={streak > 0}
        from="bump"
        className="shrink origin-left"
      >
        <Text numberOfLines={1} className="text-[15px] text-soft">
          {streak
            ? `${streak.toString()} in a row`
            : `Get ${READY_STREAK.toString()} in a row`}
        </Text>
      </Appear>
    </View>
  );
};

export const PracticeHeader = ({
  title,
  streak = 0,
  onLeave,
}: {
  title: string;
  streak?: number;
  onLeave: () => void;
}) => (
  <View className="mx-auto w-full max-w-[720px] flex-row items-center justify-between gap-3 px-4 py-2">
    <View className="shrink gap-1">
      <Text numberOfLines={1} className="font-semibold">
        {title}
      </Text>
      <Streak streak={streak} />
    </View>
    <Button small look="outline" onPress={onLeave}>
      Done
    </Button>
  </View>
);

/** What a laptop's keys do, in place of keys on the screen. */
const hintsFor = ({ queue, input, phase }: PracticeState): Hint[] => {
  if (phase !== "typing") return [["Enter", "next problem"]];
  const { format } = queue[0];
  return [
    ...(format === "multiplechoice"
      ? [["A, B, …", "choose"] satisfies Hint]
      : [...typingHints(format, input), ["C", "clear"] satisfies Hint]),
    ["H", "show me how"],
    ["Enter", "check"],
  ];
};

interface PracticeViewProps {
  title: string;
  /** The name of the trick, for the steps. */
  trick: string;
  /** To start with. */
  problems: MathProblem[];
  typing: Record<string, Typing | undefined>;
  /** Gets more problems, or nothing without a connection. */
  getMore: () => Promise<MathProblem[] | null>;
  /** After each right answer: how many there are. */
  onSolved: (solved: number) => void;
  /** Said once, under a right answer. */
  note?: string;
  onQuiz: () => void;
  onLeave: () => void;
}

/** Problems for as long as somebody likes, with help, and without a score. */
export default function PracticeView({
  title,
  trick,
  problems,
  typing,
  getMore,
  onSolved,
  note,
  onQuiz,
  onLeave,
}: PracticeViewProps) {
  useStatusBar("page");
  useBusy();
  const insets = useSafeAreaInsets();
  const typingOf = (problem: MathProblem) =>
    typing[problem.name] ?? typing["*"];
  const [state, dispatch] = useReducer(practiceReducer, undefined, () =>
    startPractice(problems, (problem) => typingOf(problem) === "right-to-left"),
  );
  const { queue, number, phase, missed, streak, solved } = state;
  const problem = queue[0] as MathProblem | undefined;

  const isLoading = useRef(false);
  const load = () => {
    if (isLoading.current) return;
    isLoading.current = true;
    void getMore().then((problems) => {
      isLoading.current = false;
      if (problems) dispatch({ type: "more", problems });
    });
  };
  // Each new problem is another chance, should the connection have been gone.
  const loadMore = useEffectEvent(load);
  const report = useEffectEvent(onSolved);
  const hasFew = queue.length <= FEW_LEFT;
  useEffect(() => {
    if (hasFew) loadMore();
  }, [hasFew, number]);
  useEffect(() => {
    if (solved) report(solved);
  }, [solved]);

  // The next one's steps come early, so that they are there at once.
  const [solutions] = useSolutions(trick, problem ? [problem] : []) as (
    ReturnType<typeof useSolutions>[number] | undefined
  )[];
  useSolutions(trick, queue.slice(1, 2));

  const isReady = phase === "right" && streak === READY_STREAK;
  const isChoice = problem?.format === "multiplechoice";
  const enter = () => {
    dispatch({ type: "enter" });
  };
  const show = () => {
    dispatch({ type: "show" });
  };
  const choose = (letter: string) => {
    dispatch({ type: "choose", letter });
  };
  useKeyPresses({
    onInput: (event) => {
      dispatch({ type: "input", event });
    },
    onEnter: enter,
    onLetter: isChoice ? choose : undefined,
    onHelp: show,
    // Then there are two buttons to choose from.
    off: isReady || !problem,
  });

  const {
    space,
    sideways,
    hasKeyboard,
    keyHeight,
    questionWidth,
    scale,
    isTight,
    figureHeight,
  } = useQuestionSize(
    problem ?? { question: "" },
    queue.some(({ figure }) => figure),
    // The help below the question, and the card around it.
    84,
  );

  const header = (
    <PracticeHeader title={title} streak={streak} onLeave={onLeave} />
  );
  const insetStyle = {
    paddingTop: insets.top,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };
  if (!problem) {
    return (
      <View className="flex-1 bg-page" style={insetStyle}>
        {header}
        <Loading failed onRetry={load} />
      </View>
    );
  }

  const { exact, figure } = problem;
  const choices = problem.choices ?? [];
  const isTyping = phase === "typing";
  const isShown = phase === "shown";
  // Plain schoolwork has no steps, on purpose.
  const helpLabel = solutions === null ? "Show the Answer" : "Show Me How";
  const boxScale = Math.min(scale, (Math.min(questionWidth, 640) - 40) / 300);

  const card = (
    <View
      className="items-center rounded-[22px] border border-line bg-card px-4"
      style={{
        gap: 18 * scale,
        paddingVertical: isTight || sideways ? 12 : 22 * scale,
      }}
    >
      <View className="w-full">
        <ProblemText
          size={(width) =>
            Math.min(
              Math.max(
                (Math.min(questionWidth, 640) - 32) / (width * 1.1),
                24 * scale,
              ),
              52 * scale,
            )
          }
          weight={700}
          align="center"
          lineHeight={1.2}
        >
          {problem.question}
        </ProblemText>
        {figure && (
          <View className="mt-3 w-full max-w-[420px] self-center">
            <FigureView
              figure={figure}
              centered
              size={17 * Math.max(1, Math.min(scale, 1.2))}
              maxHeight={figureHeight}
            />
          </View>
        )}
        {exact !== undefined && (
          <Text className="pt-2 text-center text-soft">
            Estimate: within 5% is right
          </Text>
        )}
      </View>
      {!isShown && !isChoice && (
        <View className="flex-row flex-wrap items-center justify-center gap-3">
          {problem.format === "money" && (
            <ProblemText size={30 * Math.max(1, scale)} weight={600}>
              {"\\$"}
            </ProblemText>
          )}
          <Appear from="shake" when={missed !== null}>
            <Appear from="bump" when={phase === "right"}>
              <AnswerBoxes
                state={state.input}
                scale={boxScale}
                active={isTyping}
                isRight={phase === "right"}
                onPaper
                onPressBox={(box) => {
                  dispatch({ type: "input", event: { type: "box", box } });
                }}
              />
            </Appear>
          </Appear>
          {!!problem.units && (
            <ProblemText size={20 * Math.max(1, scale)} weight={500}>
              {problem.units.replace(/^\((.*)\)$/, "$1")}
            </ProblemText>
          )}
        </View>
      )}
    </View>
  );

  /** Always as high, so that nothing moves from one problem to the next. */
  const underQuestion =
    isShown || isReady ? null : phase === "right" ? (
      <Appear key="right" from="small" duration={180}>
        <View
          role="status"
          className="min-h-12 flex-row items-center justify-between gap-3 rounded-2xl bg-good py-0.5 pr-0.5 pl-4"
        >
          <Text className="shrink py-1 font-semibold text-lg">
            {exact === undefined
              ? "Correct!"
              : `Correct! It is about ${problem.answer.replace(/\$/g, "")}.`}
          </Text>
          {hasKeyboard && (
            <Button small onPress={enter}>
              Next Problem
            </Button>
          )}
        </View>
      </Appear>
    ) : (
      <View
        className={cn(
          "min-h-12 flex-row items-center gap-3",
          missed === null ? "justify-center" : "justify-between",
        )}
      >
        {missed !== null && (
          <Appear from="still" className="shrink pl-1">
            <Text role="status" className="font-semibold">
              Not quite. Try again.
            </Text>
          </Appear>
        )}
        <Button small look="outline" className="px-5" onPress={show}>
          {helpLabel}
        </Button>
      </View>
    );

  const solution = (
    <View className="gap-4">
      <View role="status" className="gap-1 rounded-[18px] bg-pale px-4 py-3">
        <View className="min-h-9 flex-row items-center justify-between gap-3">
          <Text className="shrink font-semibold text-lg">
            {exact === undefined ? "The answer is" : "It is about"}
          </Text>
          <View className="shrink">
            <ProblemText size={26} weight={700} align="right">
              {written(problem, problem.answer)}
            </ProblemText>
          </View>
        </View>
        {exact !== undefined && (
          <Text className="text-[15px]">{rangeText(exact)}</Text>
        )}
      </View>
      {solutions && (
        <View className="rounded-[18px] border border-line bg-card px-4 py-4">
          <Solutions solutions={solutions} problem={problem.question} />
        </View>
      )}
    </View>
  );

  const choiceHeight = Math.min(
    Math.max((space * (sideways ? 0.9 : 0.42)) / (choices.length + 1) - 8, 44),
    60,
  );
  const enterLabel = phase === "right" ? "Next" : "Check";
  const keys = isChoice ? (
    <View className="gap-3">
      <Choices
        choices={choices}
        selected={state.choice}
        height={choiceHeight}
        onSelect={choose}
      />
      <Button look="deep" disabled={!state.choice} onPress={enter}>
        {enterLabel}
      </Button>
    </View>
  ) : hasKeyboard ? null : (
    <Keypad
      format={problem.format}
      state={state.input}
      twoParts={typingOf(problem) === "two-parts"}
      keyHeight={space < 600 && !sideways ? keyHeight - 5 : keyHeight}
      enterLabel={enterLabel}
      onInput={(event) => {
        dispatch({ type: "input", event });
      }}
      onEnter={enter}
    />
  );
  const bottom = { paddingBottom: Math.max(insets.bottom, 12) };
  const isAnswering = !isShown && !isReady;
  const keyPanel = keys && (
    <View
      className={cn(
        "bg-coral pt-3",
        sideways ? "flex-1 justify-center" : "rounded-t-[24px]",
      )}
      style={bottom}
    >
      <View className="mx-auto w-full max-w-[560px] px-3">{keys}</View>
    </View>
  );

  return (
    <View className="flex-1 bg-page" style={insetStyle}>
      {header}
      <View className={cn("flex-1", sideways && "flex-row")}>
        <View className="flex-1">
          <ScrollView
            // Steps are read from the top.
            key={`${number.toString()} ${isShown.toString()}`}
            className="flex-1"
            contentContainerClassName={cn(
              "mx-auto w-full max-w-[720px] grow gap-4 px-4 pt-2 pb-3",
              !isShown && "justify-center",
            )}
          >
            <Appear
              from={isShown ? "rise" : "right"}
              duration={isShown ? undefined : 160}
            >
              {card}
            </Appear>
            {isShown && <Appear>{solution}</Appear>}
            {hasKeyboard && underQuestion}
            {isReady && (
              <Appear from="small">
                <Text
                  role="heading"
                  aria-level={2}
                  className="text-center font-bold text-2xl"
                >
                  Correct! {READY_STREAK} in a row.
                </Text>
                <Text className="text-center text-[17px]">
                  You’re ready for the quiz.
                </Text>
              </Appear>
            )}
            {!!note && <Text className="text-center text-soft">{note}</Text>}
          </ScrollView>
          {!hasKeyboard && underQuestion && (
            <View className="mx-auto w-full max-w-[720px] px-4 pb-3">
              {underQuestion}
            </View>
          )}
        </View>
        {isAnswering ? (
          <SlideIn
            when={number > 1 && !sideways}
            className={sideways && keys ? "w-1/2" : undefined}
          >
            {keyPanel}
          </SlideIn>
        ) : (
          <>
            <Appear
              className={cn("pt-2", sideways && "w-1/2 justify-center")}
              style={bottom}
            >
              <View className="mx-auto w-full max-w-[720px] flex-row gap-2.5 px-4">
                {isReady ? (
                  <>
                    <Button
                      look="outline"
                      className="flex-1 px-2"
                      onPress={enter}
                    >
                      Keep Practicing
                    </Button>
                    <Button className="flex-1 px-2" onPress={onQuiz}>
                      Take the Quiz
                    </Button>
                  </>
                ) : (
                  <Button className="flex-1" onPress={enter}>
                    Next Problem
                  </Button>
                )}
              </View>
            </Appear>
            {!sideways && <SlideAway>{keyPanel}</SlideAway>}
          </>
        )}
      </View>
      {hasKeyboard && !isReady && (
        <View className="px-8 pt-4 pb-8">
          <KeyHints hints={hintsFor(state)} onPage />
        </View>
      )}
    </View>
  );
}
