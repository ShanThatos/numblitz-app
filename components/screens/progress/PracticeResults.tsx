import { MemberProgress, RIGHT_TO_FIX } from "~/api/progress";
import { TrickSummary } from "~/api/tricks";
import { MathProblem } from "~/api/types";
import { Review } from "~/components/screens/results/Review";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { gradeQuiz } from "~/lib/quiz/grade";
import { X } from "lucide-react-native";
import { View } from "react-native";
import { BigCount } from "./BigCount";
import { TricksToFix } from "./TricksToFix";

/** Which tricks came off the list, and the problems to look at. */
export function PracticeResults({
  tricks,
  problems,
  answers,
  after,
  left,
  onClose,
  onMore,
}: {
  /** The tricks that were practiced. */
  tricks: TrickSummary[];
  problems: MathProblem[];
  answers: string[];
  /** The student's progress with this practice in it. */
  after: Pick<MemberProgress, "to_fix">;
  /** How many tricks are on the list now. */
  left: number;
  onClose: () => void;
  onMore: () => void;
}) {
  const wide = useWideScreen();
  const { marks, right } = gradeQuiz(problems, answers);
  const streakOf = (name: string) =>
    after.to_fix.find(({ trick }) => trick === name)?.streak ?? RIGHT_TO_FIX;
  const practiced = tricks.map((trick) => ({
    trick,
    streak: streakOf(trick.name),
  }));
  const fixed = practiced.filter(({ streak }) => streak === RIGHT_TO_FIX);
  const rightOfAll = `${right.toString()} of ${problems.length.toString()} right`;

  return (
    <SplitPage
      panel={
        <View className="gap-3">
          <View className="-mx-2 flex-row items-center justify-between gap-3">
            <IconButton
              icon={X}
              label="Close"
              color="#121014"
              onPress={onClose}
            />
            <Text className="shrink pr-2.5 text-right text-ink font-semibold">
              {rightOfAll}
            </Text>
          </View>
          <BigCount
            count={fixed.length}
            lines={[
              `${fixed.length === 1 ? "trick" : "tricks"} fixed`,
              left ? `${left.toString()} to go` : "None left!",
            ]}
          />
        </View>
      }
      footer={
        <Button
          look={wide ? "ink" : "strong"}
          onPress={left ? onMore : onClose}
        >
          {left > 1
            ? `Practice the last ${left.toString()}`
            : left
              ? "Practice the last one"
              : "Done"}
        </Button>
      }
    >
      <View className="gap-7">
        <TricksToFix
          tricks={[...practiced].sort((a, b) => b.streak - a.streak)}
        />
        <Review problems={problems} answers={answers} marks={marks} />
      </View>
    </SplitPage>
  );
}
