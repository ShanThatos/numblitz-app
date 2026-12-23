import { useCallback, useEffect, useRef, useState } from "react";
import { MathProblem } from "~/api/types";
import { Text } from "~/components/ui/text";
import { KatexWebView } from "~/components/views/katex";
import { DateTime } from "luxon";
import { Platform, ScrollView, useWindowDimensions, View } from "react-native";
import QuizAnswerInput, { QuizAnswerInputHandle } from "./components/QuizInput";
import { QuizInputEvent } from "./components/QuizInputEvent";
import QuizKeyboard from "./components/QuizKeyboard";
import { QuizKeySize } from "./components/QuizKeyboardKey";
import useKeyboardEvents from "./hooks/use-keyboard-events";
import useResetTabBarGoBack from "./hooks/use-reset-go-back";

const RemainingTime = ({
  endTime,
  onFinishTime,
}: {
  endTime: DateTime;
  onFinishTime?: () => void;
}) => {
  const [time, setTime] = useState(endTime.diffNow(["minutes", "seconds"]));
  useEffect(() => {
    const interval = setInterval(() => {
      setTime((time) => {
        if (time.minutes <= 0 && time.seconds <= 0) {
          clearInterval(interval);
          onFinishTime?.();
        }
        return endTime.diffNow(["minutes", "seconds"]);
      });
    }, 500);
    return () => {
      clearInterval(interval);
    };
  }, [endTime, onFinishTime]);
  return (
    <Text className="text-center font-mono font-bold">
      {time.toMillis() > 0 ? time.toFormat("m:ss") : "0:00"}
    </Text>
  );
};

/** Phone browsers have less height than the app, because of their toolbars. */
const useWebPhoneLayout = (): {
  sideBySide: boolean;
  keySize: QuizKeySize;
} => {
  const { width, height } = useWindowDimensions();
  const isWeb = Platform.OS === "web";
  return {
    sideBySide: isWeb && height < 500 && width > height,
    keySize:
      !isWeb || height >= 860 ? "full" : height >= 500 ? "short" : "shortest",
  };
};

interface QuizPageProps {
  problems: MathProblem[];
  title?: string;
  endTime?: DateTime;
  onFinish?: (answers: string[], reason: "end" | "time") => void;
}
export default function QuizPage({
  problems,
  title,
  endTime,
  onFinish,
}: QuizPageProps) {
  const resetTabBarGoBack = useResetTabBarGoBack();
  const { sideBySide, keySize } = useWebPhoneLayout();
  const compact = keySize !== "full";

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [currentAnswerChoice, setCurrentAnswerChoice] = useState<string | null>(
    null,
  );

  const inputRef = useRef<QuizAnswerInputHandle>(null);

  const alphas = problems[current].question
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[^a-zA-Z]/g, "");
  const fontSize = alphas.length > 5 ? "1.5em" : "2em";

  const handleKeyboardPress = useCallback(
    (event: QuizInputEvent) => {
      if (event.type === "submit") {
        setAnswers((answers) => {
          const newAnswers = [...answers];
          if (problems[current].format === "multiplechoice") {
            newAnswers[current] = currentAnswerChoice ?? "";
          } else {
            newAnswers[current] = inputRef.current?.getValue() ?? "";
          }
          setCurrentAnswerChoice(null);

          setCurrent((current) => {
            if (current === problems.length - 1) {
              onFinish?.(newAnswers, "end");
            }
            return Math.min(current + 1, problems.length - 1);
          });

          inputRef.current?.reset();
          return newAnswers;
        });
      } else if (event.type === "exit") {
        resetTabBarGoBack();
      } else if (event.type === "choice") {
        if (problems[current].format === "multiplechoice") {
          setCurrentAnswerChoice(event.value ?? null);
        }
      } else {
        inputRef.current?.handleEvent(event);
      }
    },
    [current, currentAnswerChoice, onFinish, problems, resetTabBarGoBack],
  );

  useKeyboardEvents(handleKeyboardPress);

  const problem = problems[current];
  const isChoice = problem.format === "multiplechoice";

  const keyboard = (
    <QuizKeyboard
      problem={problem}
      currentAnswerChoice={currentAnswerChoice}
      keySize={keySize}
      onPress={handleKeyboardPress}
    />
  );

  return (
    <View className={`pt-safe flex-1 bg-white ${sideBySide ? "flex-row" : ""}`}>
      <View className="flex-1">
        <View className="flex flex-row items-center justify-between border-hairline border-neutral-300 bg-neutral-100 px-4">
          <View className="w-20 py-2">
            <Text className="text-center font-mono font-bold">{`${(current + 1).toString()}/${problems.length.toString()}`}</Text>
          </View>
          <Text
            className="flex-1 text-center font-bold"
            numberOfLines={compact ? 1 : undefined}
          >
            {title}
          </Text>
          <View className="w-20 py-2">
            {endTime && (
              <RemainingTime
                endTime={endTime}
                onFinishTime={() => {
                  onFinish?.(answers, "time");
                }}
              />
            )}
          </View>
        </View>
        <View className={`flex-1 ${compact ? "px-2 py-1" : "px-4 py-2"}`}>
          {/* Scrolls only when a long question does not fit on a small screen. */}
          <ScrollView
            className="flex-1 rounded-xl border-2 border-red-100 bg-brand-background shadow-sm"
            contentContainerClassName={`grow ${compact ? "px-2 py-1" : "p-5"} ${isChoice ? "flex flex-col items-stretch justify-center" : ""}`}
            bounces={false}
          >
            <KatexWebView
              source={problem.question}
              options={{
                fontSize,
                align: "center",
                textAlign: "center",
              }}
            />
            {!isChoice && (
              <View
                className={`grow flex-row items-center justify-center ${compact ? "gap-2" : "gap-3"}`}
              >
                <QuizAnswerInput
                  ref={inputRef}
                  problem={problem}
                  compact={compact}
                />
                <Text
                  className={`shrink font-Katex ${compact ? "text-xl" : "text-3xl"}`}
                >
                  {problem.units}
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
      {sideBySide ? (
        <ScrollView className="flex-1 bg-gray-300" bounces={false}>
          {keyboard}
        </ScrollView>
      ) : (
        keyboard
      )}
    </View>
  );
}
