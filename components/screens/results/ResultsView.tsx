import { ReactNode } from "react";
import { DONE_SCORE } from "~/api/scores";
import { MathProblem } from "~/api/types";
import { IconButton } from "~/components/ui/IconButton";
import { Appear, Grow } from "~/components/ui/motion";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import { gradeQuiz } from "~/lib/quiz/grade";
import { useColors } from "~/lib/theme";
import { clock } from "~/lib/tournament";
import { X } from "lucide-react-native";
import { View } from "react-native";
import { Review } from "./Review";
import { TimeChart } from "./TimeChart";

const INK = "#121014";

const ScoreBar = ({ score }: { score: number }) => {
  const colors = useColors();
  return (
    <View
      role="img"
      aria-label={`${score.toFixed(0)} percent, ${DONE_SCORE.toString()} needed`}
      className="h-[18px] rounded-[9px] bg-[rgba(255,255,255,0.55)]"
    >
      <Grow
        side="width"
        size={`${score.toString()}%` as `${number}%`}
        style={{
          height: "100%",
          borderRadius: 9,
          backgroundColor: colors.deep,
        }}
      />
      <View
        className="absolute -bottom-[5px] -top-[5px] w-1 rounded-sm"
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
  /** The name of the trick, for the steps of each mistake. */
  trick?: string;
  problems: MathProblem[];
  answers: string[];
  times?: number[];
  /** All of it, in seconds. Without it, nothing is said about time. */
  time?: number;
  timeRanOut?: boolean;
  /** Under the score, such as how it compares with earlier ones. */
  note: string;
  /** Above the times. */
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
            <IconButton icon={X} label="Close" color={INK} onPress={onClose} />
            <Text
              numberOfLines={2}
              className="shrink pr-2.5 text-right text-ink font-semibold"
            >
              {title}
            </Text>
          </View>
          <Appear from="small">
            <View className="flex-row flex-wrap items-end gap-x-3.5 gap-y-1">
              <Text
                role="heading"
                aria-level={1}
                className="text-[80px] leading-[84px] tracking-tighter text-ink font-bold"
              >
                {score.toFixed(0)}%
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
          </Appear>
          <View className="py-1">
            <ScoreBar score={score} />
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
              <Text role="heading" aria-level={2} className="text-xl font-bold">
                {timeRanOut ? "Time ran out" : `${clock(time)} total`}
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
