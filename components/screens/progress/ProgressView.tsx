import { MemberProgress, PracticeTests, tricksToFix } from "~/api/progress";
import { usePracticeQuizScores } from "~/api/scores";
import { TrickSummary } from "~/api/tricks";
import { AccountSettings } from "~/components/screens/profile/AccountSettings";
import { ScoreList } from "~/components/screens/profile/ScoreList";
import { Fold } from "~/components/ui/Fold";
import { IconButton } from "~/components/ui/IconButton";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";
import { BigCount } from "./BigCount";
import { PracticeTest } from "./PracticeTest";
import { TestScores } from "./TestScores";
import { TricksToFix } from "./TricksToFix";

const PracticeScores = ({
  title,
  tests,
}: Pick<PracticeTests, "tests"> & { title: string }) =>
  tests.length > 0 && (
    <TestScores
      title={title}
      tests={tests.map((test) => ({ ...test, at: test.started_at }))}
    />
  );

const CompetitionScores = ({
  title,
  tests,
}: Pick<MemberProgress, "tests"> & { title: string }) =>
  tests.length > 0 && (
    <TestScores
      title={title}
      tests={tests.map((test) => ({ ...test, at: test.opens_at }))}
      note={`best ${Math.max(...tests.map(({ score }) => score)).toString()}`}
    />
  );

/** What a member should practice next, and how it is going. For the student and the parents alike. */
export function ProgressView({
  progress,
  tricks,
  onBack,
}: {
  progress: MemberProgress;
  tricks: TrickSummary[];
  onBack: () => void;
}) {
  const { data: quizzes } = usePracticeQuizScores();
  const toFix = tricksToFix(progress, tricks);
  const { practice, math_practice: math } = progress;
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
            lines={[toFix.length === 1 ? "trick" : "tricks", "to work on"]}
          />
        </View>
      }
    >
      <View className="gap-7">
        {toFix.length ? (
          <View className="gap-2.5">
            <Text className="text-[15px] text-soft">
              You missed these lately. One practice takes a trick off the list.
            </Text>
            <TricksToFix tricks={toFix} />
          </View>
        ) : (
          <View className="rounded-[18px] bg-pale p-4">
            <Text className="leading-[22px]">
              Nothing to work on right now. Tricks you miss in a quiz or a test
              show up here.
            </Text>
          </View>
        )}
        <View className="gap-5">
          <View className="gap-2.5">
            <PracticeTest
              {...practice}
              title={math ? "Number sense test" : "Practice test"}
              page="/tournament/practice"
            />
            {math && (
              <PracticeTest
                {...math}
                title="General math test"
                page="/tournament/math-practice"
              />
            )}
          </View>
          <PracticeScores
            title={math ? "Number sense practice" : "Practice scores"}
            {...practice}
          />
          {math && <PracticeScores title="General math practice" {...math} />}
          <CompetitionScores
            title={
              progress.math_tests.length
                ? "Number sense competitions"
                : "Competitions"
            }
            tests={progress.tests}
          />
          <CompetitionScores
            title="General math competitions"
            tests={progress.math_tests}
          />
        </View>
        <View className="gap-2.5">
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
