import { MemberProgress, withTricks } from "~/api/progress";
import { usePracticeQuizScores } from "~/api/scores";
import { TrickSummary } from "~/api/tricks";
import { AccountSettings } from "~/components/screens/profile/AccountSettings";
import { ScoreList } from "~/components/screens/profile/ScoreList";
import { Button } from "~/components/ui/Button";
import { Fold } from "~/components/ui/Fold";
import { IconButton } from "~/components/ui/IconButton";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";
import { BigCount } from "./BigCount";
import { TestScores } from "./TestScores";
import { TricksToFix } from "./TricksToFix";

/** "1 trick", "2 tricks" */
export const countTricks = (count: number) =>
  `${count.toString()} ${count === 1 ? "trick" : "tricks"}`;

/** What a member still gets wrong, and how it is going. For the student and the parents alike. */
export function ProgressView({
  progress,
  tricks,
  onBack,
}: {
  progress: MemberProgress;
  tricks: TrickSummary[];
  onBack: () => void;
}) {
  const router = useRouter();
  const wide = useWideScreen();
  const { data: quizzes } = usePracticeQuizScores();
  const { toFix, fixed } = withTricks(progress, tricks);
  const [firstName] = progress.name.split(" ");

  return (
    <SplitPage
      panel={
        <View className="gap-3">
          <View className="-ml-2 flex-row items-center gap-1">
            <IconButton
              icon={ChevronLeft}
              label="Back"
              color="#121014"
              onPress={onBack}
            />
            <Text
              role="heading"
              aria-level={1}
              className="shrink text-[25px] leading-8 tracking-tight text-ink font-bold"
            >
              {firstName}’s progress
            </Text>
          </View>
          <BigCount
            count={toFix.length}
            lines={[
              `${toFix.length === 1 ? "trick" : "tricks"} to work on`,
              `${fixed.length.toString()} fixed so far`,
            ]}
          />
        </View>
      }
      footer={
        toFix.length > 0 && (
          <Button
            look={wide ? "ink" : "strong"}
            onPress={() => {
              router.push("/tournament/practice");
            }}
          >
            Practice my mistakes
          </Button>
        )
      }
    >
      <View className="gap-7">
        {toFix.length ? (
          <View className="gap-2.5">
            <Text role="heading" aria-level={2} className="text-xl font-bold">
              To work on
            </Text>
            <Text className="text-[15px] text-soft">
              3 right in a row takes a trick off this list.
            </Text>
            <TricksToFix tricks={toFix} />
          </View>
        ) : (
          <View className="rounded-[18px] bg-pale p-4">
            <Text className="leading-[22px]">
              Tricks you miss in a quiz or a competition show up here.
            </Text>
          </View>
        )}
        {progress.tests.length > 0 && <TestScores tests={progress.tests} />}
        <View className="gap-2.5">
          {fixed.length > 0 && (
            <Fold title="Fixed" note={countTricks(fixed.length)}>
              <TricksToFix
                tricks={fixed.map((trick) => ({ trick, streak: 3 }))}
              />
            </Fold>
          )}
          <Fold
            title="Quizzes"
            note={quizzes ? `${quizzes.data.length.toString()} taken` : ""}
          >
            <ScoreList />
          </Fold>
          <Fold title="Settings">
            <View className="gap-7 pt-2">
              <AccountSettings onDeleted={onBack} />
            </View>
          </Fold>
        </View>
      </View>
    </SplitPage>
  );
}
