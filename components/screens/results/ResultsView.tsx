import { ReactNode } from "react";
import { DONE_SCORE } from "~/api/scores";
import { MathProblem } from "~/api/types";
import { IconButton } from "~/components/ui/IconButton";
import { Appear } from "~/components/ui/motion";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import { gradeQuiz } from "~/lib/quiz/grade";
import { useColors } from "~/lib/theme";
import { clock } from "~/lib/tournament";
import { X } from "lucide-react-native";
import { View } from "react-native";
import { Review } from "./Review";
import { TimeChart } from "./TimeChart";

const ScoreBar = ({ score }: { score: number }) => {
  const colors = useColors();
  return (
    <View
      role="img"
      aria-label={`${score.toFixed(0)} percent, ${DONE_SCORE.toString()} needed`}
      className="h-[18px] rounded-[9px] bg-[rgba(255,255,255,0.55)]"
    >
      <View
        className="h-full animate-grow-right rounded-[9px] bg-deep motion-reduce:animate-none"
        style={{ width: `${score.toString()}%` as `${number}%` }}
      />
      <View
        className="absolute -top-[5px] -bottom-[5px] w-1 rounded-xs"
        style={{
          left: `${DONE_SCORE.toString()}%` as `${number}%`,
          backgroundColor: score > DONE_SCORE ? colors.tile : colors.deep,
        }}
      />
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

  return (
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
          <Appear from="small">
            <View className="flex-row flex-wrap items-end gap-x-3.5 gap-y-1">
              <Text
                role="heading"
                aria-level={1}
                className="font-bold text-[80px] leading-[84px] tracking-tighter text-ink"
              >
                {score.toFixed(0)}%
              </Text>
              <View className="pb-2">
                <Text className="font-medium text-[17px] leading-[23px] text-ink">
                  {right} right
                </Text>
                <Text className="font-medium text-[17px] leading-[23px] text-ink">
                  {missed.join(", ") || "Every one!"}
                </Text>
              </View>
            </View>
          </Appear>
          <View className="py-1">
            <ScoreBar score={score} />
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
              <Text role="heading" aria-level={2} className="font-bold text-xl">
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
  );
}
