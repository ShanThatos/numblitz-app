import { ReactNode, useRef, useState } from "react";
import { DONE_SCORE } from "~/api/scores";
import { MathProblem } from "~/api/types";
import { Confetti, CountUp, DrawnCheck } from "~/components/ui/celebrate";
import { IconButton } from "~/components/ui/IconButton";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useElapsed from "~/hooks/use-elapsed";
import useWindowSize from "~/hooks/use-window-size";
import { Burst, easeInOut, fromBothSides, progress } from "~/lib/celebration";
import { gradeQuiz } from "~/lib/quiz/grade";
import { clock } from "~/lib/tournament";
import { X } from "lucide-react-native";
import { View, ViewInstance } from "react-native";
import { Review } from "./Review";
import { TimeChart } from "./TimeChart";

const COUNT = { from: 200, length: 1000 };
const COUNTED = COUNT.from + COUNT.length;
const CHECK_SIZE = 46;

const ScoreBar = ({
  score,
  plays,
  onPlace,
}: {
  score: number;
  plays: boolean;
  onPlace: (place: { x: number; y: number }) => void;
}) => {
  const line = useRef<ViewInstance>(null);
  const elapsed = useElapsed(COUNTED, plays);
  const filled = score * easeInOut(progress(elapsed, COUNT.from, COUNT.length));
  const goal = `${DONE_SCORE.toString()}%` as `${number}%`;
  return (
    <View
      role="img"
      aria-label={`${score.toFixed(0)} percent, ${DONE_SCORE.toString()} needed`}
      className="h-[18px] rounded-[9px] bg-[rgba(255,255,255,0.55)]"
    >
      <View
        className="h-full rounded-[9px] bg-deep"
        style={{ width: `${filled.toFixed(2)}%` as `${number}%` }}
      />
      <View
        ref={line}
        onLayout={() => {
          line.current?.measureInWindow((x, y, width, height) => {
            onPlace({ x: x + width / 2, y: y + height / 2 });
          });
        }}
        className="absolute -top-[5px] -bottom-[5px] w-1 rounded-xs bg-deep"
        style={{ left: goal }}
      />
      {score >= DONE_SCORE && (
        <View
          className="absolute -top-[14px]"
          style={{ left: goal, marginLeft: 2 - CHECK_SIZE / 2 }}
        >
          <DrawnCheck size={CHECK_SIZE} plays={plays} from={COUNTED} />
        </View>
      )}
    </View>
  );
};

const burstsOf = (
  isPerfect: boolean,
  goal: { x: number; y: number },
  { width, height }: { width: number; height: number },
): Burst[] => {
  const start = COUNTED + 180;
  const fromCheck = { ...goal, angle: 90, spread: 150, power: 800, count: 85 };
  if (!isPerfect) return [{ ...fromCheck, delay: start }];
  const sides = (power: number, count: number, delay: number) =>
    fromBothSides(width, height * 0.75, { power, count, delay: start + delay });
  return [
    { ...fromCheck, delay: start },
    ...sides(2100, 70, 450),
    ...sides(1900, 50, 1150),
  ];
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
  /** Right after the quiz. Later it is only looked up. */
  isNew?: boolean;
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
  isNew = false,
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

  const isPassed = score >= DONE_SCORE;
  const [goal, setGoal] = useState<{ x: number; y: number }>();
  const screen = useWindowSize();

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
                iconClassName="text-ink"
                onPress={onClose}
              />
              <Text
                numberOfLines={2}
                className="shrink pr-2.5 text-right font-semibold text-ink"
              >
                {title}
              </Text>
            </View>
            <View className="flex-row flex-wrap items-end gap-x-3.5 gap-y-1">
              <CountUp
                to={score}
                unit="%"
                plays={isNew}
                jump={isPassed ? 0.08 : 0}
                {...COUNT}
              />
              <View className="pb-2">
                <Text className="font-medium text-[17px] leading-[23px] text-ink">
                  {right} right
                </Text>
                <Text className="font-medium text-[17px] leading-[23px] text-ink">
                  {missed.join(", ") || "Every one!"}
                </Text>
              </View>
            </View>
            <View className={isPassed ? "py-3.5" : "py-1"}>
              <ScoreBar score={score} plays={isNew} onPlace={setGoal} />
            </View>
            <Text className="font-medium text-ink">{note}</Text>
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
                  className="font-bold text-xl"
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
      {isNew && isPassed && goal && (
        <Confetti bursts={burstsOf(score === 100, goal, screen)} />
      )}
    </View>
  );
}
