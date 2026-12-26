import { useFamilies } from "~/api/families";
import { MemberProgress, tricksToFix } from "~/api/progress";
import { usePracticeQuizScores } from "~/api/scores";
import { TrickSummary } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { DoneBar } from "~/components/screens/home/Family";
import { ScoreList } from "~/components/screens/profile/ScoreList";
import { AccountButton } from "~/components/screens/sections/AccountButton";
import { Button } from "~/components/ui/Button";
import { Fold } from "~/components/ui/Fold";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { BigCount } from "./BigCount";
import { TestScores } from "./TestScores";
import { TricksToFix } from "./TricksToFix";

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

const ToFix = ({ tricks }: { tricks: TrickSummary[] }) =>
  tricks.length ? (
    <View className="gap-2.5">
      <Text className="text-[15px] text-soft">
        You missed these lately. One practice takes a trick off the list.
      </Text>
      <TricksToFix tricks={tricks} />
    </View>
  ) : (
    <View className="rounded-[18px] bg-pale p-4">
      <Text className="leading-[22px]">
        Nothing to work on right now. Tricks you miss in a quiz or a test show
        up here.
      </Text>
    </View>
  );

/** How many tricks of each drawer are done. */
const TricksDone = () => {
  const { families } = useFamilies();
  if (!families) return null;
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Tricks done
      </Text>
      <View className="rounded-[18px] border border-line bg-card px-4 py-1.5">
        {families.map(({ name, title, tricks, done }) => (
          <View
            key={name}
            className="min-h-10 flex-row items-center gap-3 py-1.5"
          >
            <Text className="flex-1 leading-5">{title}</Text>
            <View className="w-16 web:md:w-24">
              <DoneBar count={tricks.length} done={done} />
            </View>
            <Text className="w-[52px] text-right text-[15px] text-soft">
              {done} of {tricks.length}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const Quizzes = () => {
  const { data: quizzes } = usePracticeQuizScores();
  return (
    <Fold
      title="Quizzes"
      note={quizzes ? `${quizzes.data.length.toString()} taken` : ""}
    >
      <ScoreList />
    </Fold>
  );
};

const SignUp = () => {
  const router = useRouter();
  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-pale py-2.5 pl-4 pr-2.5">
      <Text className="flex-1 leading-[22px]">
        An account keeps this on every device.
      </Text>
      <Button
        small
        onPress={() => {
          router.navigate("/profile");
        }}
      >
        Sign up
      </Button>
    </View>
  );
};

/** What is done, and what a member should practice next. For the student and the parents alike. */
export function ProgressView({
  progress,
  tricks,
}: {
  /** Only for members. */
  progress?: MemberProgress;
  tricks: TrickSummary[];
}) {
  const wide = useWideScreen();
  const { session } = useSession();
  const { families = [] } = useFamilies();
  const toFix = progress && tricksToFix(progress, tricks);
  const done = families.reduce((sum, family) => sum + family.done, 0);
  const count = families.reduce((sum, { tricks }) => sum + tricks.length, 0);

  return (
    <SplitPage
      panel={
        <View className="gap-3">
          <View className="min-h-11 flex-row items-center">
            <Text
              role="heading"
              aria-level={1}
              className="flex-1 text-[25px] leading-8 tracking-tight text-ink font-bold"
            >
              {progress
                ? `${progress.name.split(" ")[0]}’s progress`
                : "Progress"}
            </Text>
            {!wide && <AccountButton color="#121014" className="-mr-2.5" />}
          </View>
          {toFix ? (
            <BigCount
              count={toFix.length}
              lines={[toFix.length === 1 ? "trick" : "tricks", "to work on"]}
            />
          ) : (
            <BigCount
              count={done}
              lines={[`of ${count.toString()} tricks`, "done"]}
            />
          )}
        </View>
      }
    >
      <View className="gap-7">
        {toFix && <ToFix tricks={toFix} />}
        {!session && <SignUp />}
        <TricksDone />
        {progress && (
          <>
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
          </>
        )}
        {session && <Quizzes />}
      </View>
    </SplitPage>
  );
}
