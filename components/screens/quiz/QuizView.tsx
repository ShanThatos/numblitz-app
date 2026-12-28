import { useEffect, useReducer, useRef } from "react";
import { Typing } from "~/api/tricks";
import { MathProblem } from "~/api/types";
import { FigureView } from "~/components/math/FigureView";
import { ProblemText } from "~/components/math/ProblemText";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Appear, Tint } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import useKeyPresses from "~/hooks/use-key-presses";
import useQuizSpace from "~/hooks/use-quiz-space";
import useStatusBar from "~/hooks/use-status-bar";
import { isCorrectAnswer, rangeText } from "~/lib/answers";
import { InputState } from "~/lib/quiz/input";
import { quizReducer, startQuiz } from "~/lib/quiz/session";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Check, X } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnswerBoxes } from "./AnswerBoxes";
import { Choices, LETTERS } from "./Choices";
import { Hint, KeyHints, typingHints } from "./KeyHints";
import { Keypad } from "./Keypad";
import { TimeLeft } from "./TimeLeft";

const INK = "#121014";

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

const TRACK = "rgba(18,16,20,0.18)";
/** With more problems, a piece for each would be too thin to see. */
const MOST_PIECES = 30;

const Progress = ({ index, count }: { index: number; count: number }) => {
  const colors = useColors();
  return count > MOST_PIECES ? (
    <View className="px-4" aria-hidden>
      <View className="h-2.5 rounded" style={{ backgroundColor: TRACK }}>
        <View
          className="h-full rounded bg-deep"
          style={{
            width: `${((index * 100) / count).toString()}%` as `${number}%`,
          }}
        />
      </View>
    </View>
  ) : (
    <View className="flex-row gap-1 px-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <Tint
          key={i}
          color={i < index ? colors.deep : i === index ? colors.tile : TRACK}
          style={{ height: 10, flex: 1, borderRadius: 4 }}
        />
      ))}
    </View>
  );
};

/** What a laptop's keys do, in place of keys on the screen. */
const hintsFor = (format: MathProblem["format"], input: InputState): Hint[] =>
  format === "multiplechoice"
    ? [
        ["A, B, …", "choose"],
        ["Enter", "next question"],
      ]
    : [
        ...typingHints(format, input),
        ["← →", "move"],
        ["Home / End", "front, end"],
        ["C", "clear"],
        ["Enter", "next question"],
      ];

/** In practice: right or wrong, and what the answer is. */
const Checked = ({
  problem,
  answer,
}: {
  problem: MathProblem;
  answer: string;
}) => {
  const isRight = isCorrectAnswer(answer, problem);
  const { exact } = problem;
  const isChoice = problem.format === "multiplechoice";
  const expected = isChoice
    ? (problem.choices?.[LETTERS.indexOf(problem.answer)] ?? problem.answer)
    : (problem.format === "money" ? "\\$" : "") + problem.answer;
  const Icon = isRight ? Check : X;
  return (
    <View
      role="status"
      className="w-full max-w-[420px] gap-1.5 rounded-[18px] bg-tile px-4 py-3"
    >
      <View className="flex-row items-center gap-3">
        <View
          className={cn(
            "h-9 w-9 items-center justify-center rounded-xl",
            isRight ? "bg-[#BBF7D0]" : "bg-[#FECACA]",
          )}
        >
          <Icon size={22} strokeWidth={3} color={INK} />
        </View>
        <Text className="flex-1 text-lg text-ink font-semibold">
          {exact !== undefined
            ? `${isRight ? "Right" : "Not close enough"}. It is about`
            : isRight
              ? "Right"
              : "The answer is"}
        </Text>
        {(!isRight || exact !== undefined) && (
          <ProblemText size={26} weight={700} color={INK}>
            {expected}
          </ProblemText>
        )}
      </View>
      {!isRight && exact !== undefined && (
        <Text className="text-[15px] text-ink">{rangeText(exact)}</Text>
      )}
    </View>
  );
};

export interface QuizResult {
  answers: string[];
  /** Seconds spent on each answered problem. */
  times: number[];
  reason: "end" | "time";
}

interface QuizViewProps {
  title: string;
  problems: MathProblem[];
  typing: Record<string, Typing | undefined>;
  /** When the clock runs out, in milliseconds. Without it there is no clock. */
  endsAt?: number;
  /** Checks each answer before the next problem. */
  isPractice?: boolean;
  onFinish: (result: QuizResult) => void;
  onLeave: () => void;
}

export default function QuizView({
  title,
  problems,
  typing,
  endsAt,
  isPractice = false,
  onFinish,
  onLeave,
}: QuizViewProps) {
  useStatusBar("coral");
  const insets = useSafeAreaInsets();
  const typingOf = (problem: MathProblem) =>
    typing[problem.name] ?? typing["*"];

  const [state, dispatch] = useReducer(quizReducer, undefined, () =>
    startQuiz(
      {
        problems,
        rightToLeft: problems.map(
          (problem) => typingOf(problem) === "right-to-left",
        ),
        checksEach: isPractice,
      },
      Date.now(),
    ),
  );
  const { index, answers, times, finished, checking } = state;

  const reported = useRef(false);
  const finish = (reason: QuizResult["reason"]) => {
    if (reported.current) return;
    reported.current = true;
    onFinish({ answers, times, reason });
  };
  useEffect(() => {
    if (finished) finish("end");
  });

  const enter = () => {
    dispatch({ type: "enter", now: Date.now() });
  };
  const choose = (letter: string) => {
    dispatch({ type: "choose", letter });
  };
  const problem = problems[index];
  const isChoice = problem.format === "multiplechoice";
  useKeyPresses({
    onInput: (event) => {
      dispatch({ type: "input", event });
    },
    onEnter: enter,
    onLetter: isChoice ? choose : undefined,
  });

  const { width, space, sideways, hasKeyboard, ...quizSpace } = useQuizSpace();
  // Drawings need room on small phones. The keys stay the same for the whole quiz.
  const keyHeight =
    !sideways && space < 740 && problems.some(({ figure }) => figure)
      ? Math.min(quizSpace.keyHeight, 48)
      : quizSpace.keyHeight;
  const questionHeight = hasKeyboard
    ? space - 180
    : sideways
      ? space - 60
      : space - 90 - keyHeight * 4 - 36;
  const questionWidth = (sideways ? width / 2 : Math.min(width, 1000)) - 32;
  const { figure } = problem;
  const usualScale = clamp(
    questionHeight / 330,
    0.68,
    hasKeyboard ? 1.7 : 1.15,
  );
  const isTight = !!figure && questionHeight < 400;
  const scale = isTight ? 0.72 : usualScale;
  // The answer box must stay in sight below the drawing.
  const lines = Math.ceil(
    (problem.question.length * 26 * scale * 0.56) / questionWidth,
  );
  const figureHeight = isTight
    ? clamp(questionHeight - lines * 31 * scale - 74 * scale - 52, 100, 220)
    : Math.max(150, questionHeight * 0.55);

  const answer = checking ? (
    <Appear
      from="small"
      duration={180}
      style={{ width: "100%", maxWidth: 420 }}
    >
      <Checked problem={problem} answer={answers[index]} />
    </Appear>
  ) : (
    !isChoice && (
      <View className="flex-row flex-wrap items-center justify-center gap-3">
        {problem.format === "money" && (
          <ProblemText size={30 * Math.max(1, scale)} weight={600} color={INK}>
            {"\\$"}
          </ProblemText>
        )}
        <AnswerBoxes
          state={state.input}
          scale={Math.min(scale, questionWidth / 300)}
          onPressBox={(box) => {
            dispatch({ type: "input", event: { type: "box", box } });
          }}
        />
        {!!problem.units && (
          <ProblemText size={20 * Math.max(1, scale)} weight={500} color={INK}>
            {problem.units.replace(/^\((.*)\)$/, "$1")}
          </ProblemText>
        )}
      </View>
    )
  );

  const question = (
    <ScrollView
      className="flex-1"
      bounces={false}
      contentContainerClassName="grow items-center justify-center px-4 py-3"
      contentContainerStyle={{ gap: 20 * scale }}
    >
      {/* Quick, because a clock may be running. As wide as the page: a box that
          fits its words can be rounded down, and then they go on below it,
          under the answer. */}
      <Appear key={index} from="right" duration={160} style={{ width: "100%" }}>
        <ProblemText
          size={(width) =>
            clamp(questionWidth / (width * 1.1), 26 * scale, 60 * scale)
          }
          weight={700}
          color={INK}
          align="center"
          lineHeight={1.2}
        >
          {problem.question}
        </ProblemText>
        {figure && (
          <View
            className={cn(
              "mt-3 self-center rounded-[18px] bg-tile px-4",
              isTight ? "py-2" : "py-3",
            )}
            style={{ width: "100%", maxWidth: 420 * Math.max(1, scale) }}
          >
            <FigureView
              figure={figure}
              centered
              onTile
              size={17 * Math.max(1, scale)}
              maxHeight={figureHeight}
            />
          </View>
        )}
        {problem.exact !== undefined && (
          <Text className="pt-2 text-center text-[17px] text-ink font-medium">
            Estimate: within 5% is right
          </Text>
        )}
      </Appear>
      {answer}
    </ScrollView>
  );

  const choiceHeight = clamp(
    (space * (sideways ? 0.9 : 0.5)) / ((problem.choices?.length ?? 0) + 1) - 8,
    44,
    64,
  );
  const controls = checking ? (
    <Button look="deep" onPress={enter}>
      {index + 1 === problems.length ? "Finish" : "Next"}
    </Button>
  ) : isChoice ? (
    <View className="gap-3">
      <Choices
        choices={problem.choices ?? []}
        selected={state.choice}
        height={choiceHeight}
        onSelect={choose}
      />
      <Button look="deep" onPress={enter}>
        {state.choice || isPractice ? "Enter" : "Skip"}
      </Button>
    </View>
  ) : (
    !hasKeyboard && (
      <Keypad
        format={problem.format}
        state={state.input}
        twoParts={typingOf(problem) === "two-parts"}
        keyHeight={keyHeight}
        onInput={(event) => {
          dispatch({ type: "input", event });
        }}
        onEnter={enter}
      />
    )
  );

  return (
    <View
      className="flex-1 bg-coral"
      style={{
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View
        className="flex-row items-center justify-between px-2"
        style={{ paddingVertical: sideways ? 0 : 6 }}
      >
        <View className="w-24">
          <IconButton icon={X} label="Leave" color={INK} onPress={onLeave} />
        </View>
        <Text className="text-[17px] text-ink font-semibold">
          {hasKeyboard && `${title}, `}
          {index + 1} of {problems.length}
        </Text>
        <View className="w-24 items-end pr-2.5">
          {isPractice ? (
            <Text className="text-[15px] text-ink font-medium">Practice</Text>
          ) : (
            endsAt !== undefined && (
              <TimeLeft
                endsAt={endsAt}
                onTimeUp={() => {
                  finish("time");
                }}
              />
            )
          )}
        </View>
      </View>
      <Progress index={index} count={problems.length} />
      <View className={cn("flex-1", sideways && "flex-row")}>
        {question}
        <View
          className={cn(
            "mx-auto w-full max-w-[560px] px-3",
            sideways && "max-w-[50%] justify-center",
          )}
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          {controls}
        </View>
      </View>
      {hasKeyboard && (
        <View className="px-8 pb-8">
          <KeyHints hints={hintsFor(problem.format, state.input)} />
        </View>
      )}
    </View>
  );
}
