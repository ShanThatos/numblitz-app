import { ReactNode, useRef, useState } from "react";
import { DONE_SCORE } from "~/api/scores";
import { MathProblem } from "~/api/types";
import {
  Confetti,
  DrawnCheck,
  easeInOut,
  part,
  useElapsed,
} from "~/components/ui/celebrate";
import { IconButton } from "~/components/ui/IconButton";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import { gradeQuiz } from "~/lib/quiz/grade";
import { useColors } from "~/lib/theme";
import { clock } from "~/lib/tournament";
import { X } from "lucide-react-native";
import { useWindowDimensions, View, ViewInstance } from "react-native";
import { Review } from "./Review";
import { TimeChart } from "./TimeChart";

const INK = "#121014";

const RISE = 1000;

const ScoreBar = ({
  score,
  elapsed,
  onPlace,
}: {
  score: number;
  elapsed: number;
  onPlace: (x: number, y: number) => void;
}) => {
  const colors = useColors();
  const badge = useRef<ViewInstance>(null);
  return (
    <View
      role="img"
      aria-label={`${score.toFixed(0)} percent, ${DONE_SCORE.toString()} needed`}
      className="h-[18px] rounded-[9px] bg-[rgba(255,255,255,0.55)]"
    >
      <View
        style={{
          width:
            `${(score * easeInOut(part(elapsed, 250, RISE))).toFixed(2)}%` as `${number}%`,
          height: "100%",
          borderRadius: 9,
          backgroundColor: colors.deep,
        }}
      />
      <View
        ref={badge}
        onLayout={() => {
          badge.current?.measureInWindow((x, y, width, height) => {
            onPlace(x + width / 2, y + height / 2);
          });
        }}
        className="absolute -bottom-[5px] -top-[5px] w-1 rounded-sm"
        style={{
          left: `${DONE_SCORE.toString()}%` as `${number}%`,
          backgroundColor: colors.deep,
        }}
      />
      {score >= DONE_SCORE && (
        <View
          className="absolute"
          style={{
            left: `${DONE_SCORE.toString()}%` as `${number}%`,
            top: -14,
            marginLeft: -21,
          }}
        >
          <DrawnCheck size={46} elapsed={elapsed - 250 - RISE} />
        </View>
      )}
    </View>
  );
};

interface ResultsViewProps {
  title: string;
  trick?: string;
  problems: MathProblem[];
  answers: string[];
  times?: number[];
  time?: number;
  timeRanOut?: boolean;
  note: string;
  notice?: ReactNode;
  footer: ReactNode;
  onClose: () => void;
}

export default function ResultsView({
  title,
  trick,
  problems,
  answers,
  times,
  time,
  timeRanOut,
  note,
  notice,
  footer,
  onClose,
}: ResultsViewProps) {
  const { marks, right, wrong, skipped, score } = gradeQuiz(problems, answers);
  const missed = [
    wrong && `${wrong.toString()} wrong`,
    skipped && `${skipped.toString()} skipped`,
  ].filter(Boolean);

  const average = Math.max(
    1,
    Math.round((time ?? 0) / Math.max(answers.length, 1)),
  );

  const elapsed = useElapsed(6000);
  const [goal, setGoal] = useState<[number, number]>();
  const { width, height } = useWindowDimensions();
  const shown = score * easeInOut(part(elapsed, 250, RISE));
  const isPassed = score >= DONE_SCORE;
  const isPerfect = score === 100;
  const popped = part(elapsed, 250 + RISE, 420);
  const start = 250 + RISE + 180;
  const up = { angle: 90, spread: 150 };

  return (
    <View className="flex-1">
      <SplitPage
        footer={footer}
        panel={
          <View className="gap-3">
            <View className="-mx-2 flex-row items-center justify-between gap-3">
              <IconButton
                icon={X}
                label="Close"
                color={INK}
                onPress={onClose}
              />
              <Text
                numberOfLines={2}
                className="shrink pr-2.5 text-right text-ink font-semibold"
              >
                {title}
              </Text>
            </View>
            <View>
              <View className="flex-row flex-wrap items-end gap-x-3.5 gap-y-1">
                <Text
                  role="heading"
                  aria-level={1}
                  className="text-[80px] leading-[84px] tracking-tighter text-ink font-bold"
                  style={{
                    transformOrigin: "left bottom",
                    transform: [
                      {
                        scale:
                          1 +
                          (isPassed ? (isPerfect ? 0.1 : 0.07) : 0) *
                            Math.sin(popped * Math.PI),
                      },
                    ],
                  }}
                >
                  {shown.toFixed(0)}%
                </Text>
                <View className="pb-2">
                  <Text className="text-[17px] leading-[23px] text-ink font-medium">
                    {right} right
                  </Text>
                  <Text className="text-[17px] leading-[23px] text-ink font-medium">
                    {missed.join(", ") || "Every one!"}
                  </Text>
                </View>
              </View>
            </View>
            <View className={isPassed ? "py-3.5" : "py-1"}>
              <ScoreBar
                score={score}
                elapsed={elapsed}
                onPlace={(x, y) => {
                  setGoal([x, y]);
                }}
              />
            </View>
            <Text className="text-ink font-medium">{note}</Text>
          </View>
        }
      >
        <View className="gap-5">
          {notice}
          {time !== undefined && (
            <View className="gap-2.5">
              <View className="flex-row items-baseline justify-between">
                <Text
                  role="heading"
                  aria-level={2}
                  className="text-xl font-bold"
                >
                  {timeRanOut ? "Time Ran Out" : `${clock(time)} Total`}
                </Text>
                <Text className="text-[15px] text-soft">
                  {timeRanOut
                    ? `${answers.length.toString()} of ${problems.length.toString()} reached`
                    : answers.length > 0
                      ? `about ${average.toString()} ${average === 1 ? "second" : "seconds"} each`
                      : ""}
                </Text>
              </View>
              {!!times?.length && <TimeChart marks={marks} times={times} />}
            </View>
          )}
          <Review
            trick={trick}
            problems={problems}
            answers={answers}
            marks={marks}
            times={times}
          />
        </View>
      </SplitPage>
      {isPassed && goal && (
        <Confetti
          elapsed={elapsed}
          bursts={[
            {
              x: goal[0],
              y: goal[1],
              ...up,
              power: 800,
              count: 85,
              delay: start,
            },
            ...(isPerfect
              ? [
                  {
                    x: -10,
                    y: height * 0.75,
                    angle: 68,
                    spread: 34,
                    power: 2100,
                    count: 70,
                    delay: start + 450,
                  },
                  {
                    x: width + 10,
                    y: height * 0.75,
                    angle: 112,
                    spread: 34,
                    power: 2100,
                    count: 70,
                    delay: start + 450,
                  },
                  {
                    x: -10,
                    y: height * 0.75,
                    angle: 62,
                    spread: 40,
                    power: 1900,
                    count: 50,
                    delay: start + 1150,
                  },
                  {
                    x: width + 10,
                    y: height * 0.75,
                    angle: 118,
                    spread: 40,
                    power: 1900,
                    count: 50,
                    delay: start + 1150,
                  },
                ]
              : []),
          ]}
        />
      )}
    </View>
  );
}
