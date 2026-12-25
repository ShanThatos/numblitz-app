import { useEffect, useReducer, useRef, useState } from "react";
import { Typing } from "~/api/tricks";
import { MathProblem } from "~/api/types";
import { ProblemText } from "~/components/math/ProblemText";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Text } from "~/components/ui/Text";
import useKeyPresses from "~/hooks/use-key-presses";
import useStatusBar from "~/hooks/use-status-bar";
import { answerLike, isCorrectAnswer } from "~/lib/answers";
import { formOf, hasPoint } from "~/lib/quiz/input";
import { quizReducer, startQuiz } from "~/lib/quiz/session";
import { cn } from "~/lib/utils";
import { Check, X } from "lucide-react-native";
import { Platform, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnswerBoxes } from "./AnswerBoxes";
import { Choices, LETTERS } from "./Choices";
import { FormPicker } from "./FormPicker";
import { Keypad } from "./Keypad";

const INK = "#121014";

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

const TimeLeft = ({
  endsAt,
  onTimeUp,
}: {
  endsAt: number;
  onTimeUp: () => void;
}) => {
  const [now, setNow] = useState(Date.now);
  const latestOnTimeUp = useRef(onTimeUp);
  useEffect(() => {
    latestOnTimeUp.current = onTimeUp;
  });
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
      if (Date.now() < endsAt) return;
      clearInterval(interval);
      latestOnTimeUp.current();
    }, 250);
    return () => {
      clearInterval(interval);
    };
  }, [endsAt]);

  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return (
    <Text role="timer" className="text-[19px] text-ink font-bold">
      {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}
    </Text>
  );
};

const TRACK = "rgba(18,16,20,0.18)";
/** With more problems, a piece for each would be too thin to see. */
const MOST_PIECES = 30;

const Progress = ({ index, count }: { index: number; count: number }) =>
  count > MOST_PIECES ? (
    <View className="px-4" aria-hidden>
      <View className="h-2.5 rounded" style={{ backgroundColor: TRACK }}>
        <View
          className="h-full rounded bg-ink"
          style={{
            width: `${((index * 100) / count).toString()}%` as `${number}%`,
          }}
        />
      </View>
    </View>
  ) : (
    <View className="flex-row gap-1 px-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          className="h-2.5 flex-1 rounded"
          style={{
            backgroundColor: i < index ? INK : i === index ? "#fff" : TRACK,
          }}
        />
      ))}
    </View>
  );

/** What a laptop's keys do, in place of keys on the screen. */
const KeyHints = ({
  problem,
  boxes,
}: {
  problem: MathProblem;
  boxes: number;
}) => {
  const form = formOf(problem);
  const hints =
    form === "multiplechoice"
      ? [
          ["A, B, …", "choose"],
          ["Enter", "next question"],
        ]
      : [
          ...(form === "any" && boxes === 1
            ? [
                ["/", "fraction"],
                ["Space", "mixed number"],
              ]
            : []),
          ...(boxes > 1 ? [["Tab", "next box"]] : []),
          ["−", "sign"],
          ...(hasPoint(form, boxes) ? [[".", "point"]] : []),
          ["← →", "move"],
          ["Home / End", "front, end"],
          ["C", "clear"],
          ["Enter", "next question"],
        ];
  return (
    <View className="flex-row flex-wrap items-center justify-center gap-x-7 gap-y-3 px-8 pb-8">
      {hints.map(([key, action]) => (
        <View key={key} className="flex-row items-center gap-2">
          <View className="rounded-lg bg-[#fff] px-2.5 py-1">
            <Text className="text-[15px] text-ink font-semibold">{key}</Text>
          </View>
          <Text className="text-ink">{action}</Text>
        </View>
      ))}
    </View>
  );
};

/** In practice: right or wrong, and what the answer is. */
const Checked = ({
  problem,
  answer,
}: {
  problem: MathProblem;
  answer: string;
}) => {
  const isRight = isCorrectAnswer(answer, problem);
  const isChoice = problem.format === "multiplechoice";
  const expected = isChoice
    ? (problem.choices?.[LETTERS.indexOf(problem.answer)] ?? problem.answer)
    : (problem.format === "money" ? "\\$" : "") + answerLike(answer, problem);
  const Icon = isRight ? Check : X;
  return (
    <View
      role="status"
      className="w-full max-w-[420px] gap-1.5 rounded-[18px] bg-[#fff] px-4 py-3"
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
          {isRight ? "Right" : "The answer is"}
        </Text>
        {!isRight && (
          <ProblemText size={26} weight={700} color={INK}>
            {expected}
          </ProblemText>
        )}
      </View>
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
  /** Under the answer to some problems, by the name of the kind of problem. */
  notes?: Record<string, string | undefined>;
  /** Given before, to go on after the last of them. */
  firstAnswers?: string[];
  /** After each new answer, with all of them so far. */
  onAnswer?: (answers: string[]) => void;
  onFinish: (result: QuizResult) => void;
  onLeave: () => void;
}

export default function QuizView({
  title,
  problems,
  typing,
  endsAt,
  notes,
  firstAnswers,
  onAnswer,
  onFinish,
  onLeave,
}: QuizViewProps) {
  useStatusBar("coral");
  const { width, height } = useWindowDimensions();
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
        checksEach: endsAt === undefined,
      },
      Date.now(),
      firstAnswers,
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

  const latestOnAnswer = useRef(onAnswer);
  useEffect(() => {
    latestOnAnswer.current = onAnswer;
  });
  const reportedAnswers = useRef(answers);
  useEffect(() => {
    if (reportedAnswers.current === answers) return;
    reportedAnswers.current = answers;
    latestOnAnswer.current?.(answers);
  }, [answers]);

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

  // Phone browsers have less height than the app, because of their toolbars.
  const space = height - insets.top - insets.bottom;
  const sideways = space < 500 && width > height;
  const hasKeyboard =
    Platform.OS === "web" &&
    width >= 900 &&
    space >= 500 &&
    window.matchMedia("(pointer: fine)").matches;
  const keyHeight = sideways
    ? clamp((space - 24) / 4 - 8, 34, 58)
    : clamp((space - 270) / 5 - 8, 36, 58);
  const questionHeight = hasKeyboard
    ? space - 180
    : sideways
      ? space - 60
      : space - 90 - keyHeight * 5 - 44;
  const questionWidth = (sideways ? width / 2 : Math.min(width, 1000)) - 32;
  const scale = clamp(questionHeight / 330, 0.68, hasKeyboard ? 1.7 : 1.15);

  const answer = checking ? (
    <Checked problem={problem} answer={answers[index]} />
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
        {problem.any_form && (
          <View className="w-full items-center">
            <FormPicker
              count={state.input.boxes.length}
              onPick={(count) => {
                dispatch({ type: "input", event: { type: "form", count } });
              }}
            />
          </View>
        )}
      </View>
    )
  );

  const note = notes?.[problem.name];
  const question = (
    <ScrollView
      className="flex-1"
      bounces={false}
      contentContainerClassName="grow items-center justify-center px-4 py-3"
      contentContainerStyle={{ gap: 20 * scale }}
    >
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
      {answer}
      {!!note && (
        <Text className="text-center text-[17px] text-ink font-medium">
          {note}
        </Text>
      )}
    </ScrollView>
  );

  const choiceHeight = clamp(
    (space * (sideways ? 0.9 : 0.5)) / ((problem.choices?.length ?? 0) + 1) - 8,
    44,
    64,
  );
  const controls = checking ? (
    <Button look="ink" onPress={enter}>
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
      <Button look="ink" onPress={enter}>
        Enter
      </Button>
    </View>
  ) : (
    !hasKeyboard && (
      <Keypad
        form={formOf(problem)}
        state={state.input}
        twoParts={typingOf(problem) === "two-parts"}
        keyHeight={keyHeight}
        flat={sideways}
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
          {endsAt === undefined ? (
            <Text className="text-[15px] text-ink font-medium">No clock</Text>
          ) : (
            <TimeLeft
              endsAt={endsAt}
              onTimeUp={() => {
                finish("time");
              }}
            />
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
        <KeyHints problem={problem} boxes={state.input.boxes.length} />
      )}
    </View>
  );
}
