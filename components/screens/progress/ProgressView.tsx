import { useFamilies } from "~/api/families";
import { MemberProgress, tricksToFix } from "~/api/progress";
import { usePracticeQuizScores } from "~/api/scores";
import { TrickSummary } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { DoneBar } from "~/components/screens/home/Family";
import { ScoreList } from "~/components/screens/profile/ScoreList";
import { AccountButton } from "~/components/screens/sections/AccountButton";
import { BandPage } from "~/components/ui/BandPage";
import { Button } from "~/components/ui/Button";
import { Fold } from "~/components/ui/Fold";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { scoresOf } from "~/lib/scoreChart";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { BigCount } from "./BigCount";
import { ScoreChart } from "./ScoreChart";
import { TricksToFix } from "./TricksToFix";

const Scores = ({ progress }: { progress: MemberProgress }) => {
  const subjects = [
    {
      title: "Number sense",
      scores: scoresOf(progress.tests, progress.practice),
    },
    {
      title: "General math",
      scores: scoresOf(progress.math_tests, progress.math_practice),
    },
  ].filter(({ scores }) => scores.length > 0);
  if (!subjects.length) return null;
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Test scores
      </Text>
      {subjects.map((subject) => (
        <ScoreChart key={subject.title} {...subject} />
      ))}
    </View>
  );
};

const ToFix = ({ tricks }: { tricks: TrickSummary[] }) =>
  tricks.length ? (
    <View className="gap-2.5">
      <Text className="text-[15px] text-soft">
        You missed these lately. Practice one to take it off the list.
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
        Tricks done by topic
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
  if (!quizzes?.data.length) return null;
  return (
    <Fold title="Quizzes" note={`${quizzes.data.length.toString()} taken`}>
      <ScoreList />
    </Fold>
  );
};

/** What to do next, with its button. */
const Notice = ({
  text,
  action,
  onPress,
}: {
  text: string;
  action: string;
  onPress: () => void;
}) => {
  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-pale py-2.5 pl-4 pr-2.5">
      <Text className="flex-1 leading-[22px]">{text}</Text>
      <Button small onPress={onPress}>
        {action}
      </Button>
    </View>
  );
};

/** What is done, and what a member should practice next. For the student and the parents alike. */
export function ProgressView({
  progress,
  tricks,
  onRetry,
}: {
  /** Set when the scores of a test didn’t load. */
  onRetry?: () => void;
  /** Only for members. */
  progress?: MemberProgress;
  tricks: TrickSummary[];
}) {
  const router = useRouter();
  const wide = useWideScreen();
  const { session } = useSession();
  const { families = [] } = useFamilies();
  const toFix = progress && tricksToFix(progress, tricks);
  const done = families.reduce((sum, family) => sum + family.done, 0);
  const count = families.reduce((sum, { tricks }) => sum + tricks.length, 0);

  return (
    <BandPage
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
        {!session ? (
          <Notice
            text="Sign up to see your progress on any device."
            action="Sign up"
            onPress={() => {
              router.navigate("/profile");
            }}
          />
        ) : onRetry ? (
          <Notice
            text="Your test scores didn’t load."
            action="Try again"
            onPress={onRetry}
          />
        ) : (
          !progress &&
          !done && (
            <Notice
              text="Pass a trick’s quiz, and it counts here."
              action="See tricks"
              onPress={() => {
                router.navigate("/");
              }}
            />
          )
        )}
        {progress && <Scores progress={progress} />}
        <TricksDone />
        {session && <Quizzes />}
      </View>
    </BandPage>
  );
}
