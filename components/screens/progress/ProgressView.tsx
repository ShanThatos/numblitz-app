import { ReactNode, useState } from "react";
import { FamilyWithTricks, useFamilies } from "~/api/families";
import { MemberProgress, tricksToFix } from "~/api/progress";
import { usePracticeQuizScores } from "~/api/scores";
import { TrickSummary } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { DoneBar } from "~/components/screens/home/Family";
import { LEARN_TABS, TAB_NAMES } from "~/components/screens/home/LearnTabs";
import { ScoreList } from "~/components/screens/profile/ScoreList";
import { AccountButton } from "~/components/screens/sections/AccountButton";
import { BandPage } from "~/components/ui/BandPage";
import { Notice } from "~/components/ui/Notice";
import { Tabs } from "~/components/ui/Tabs";
import { Text } from "~/components/ui/Text";
import useTopBar from "~/hooks/use-top-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { ACCOUNT } from "~/lib/account";
import { scoresOf } from "~/lib/scoreChart";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { BigCount } from "./BigCount";
import { ScoreChart } from "./ScoreChart";
import { TricksToFix } from "./TricksToFix";

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="gap-2.5">
    <Text role="heading" aria-level={2} className="text-xl font-bold">
      {title}
    </Text>
    {children}
  </View>
);

/** The subjects that have scores. */
const subjectsWith = (progress: MemberProgress) =>
  [
    {
      title: "Number Sense",
      scores: scoresOf(progress.tests, progress.practice),
    },
    {
      title: "General Math",
      scores: scoresOf(progress.math_tests, progress.math_practice),
    },
  ].filter(({ scores }) => scores.length > 0);

/** One subject at a time, so that the page stays short. */
const Scores = ({ progress }: { progress: MemberProgress }) => {
  const [picked, setPicked] = useState("Number Sense");
  const subjects = subjectsWith(progress);
  if (!subjects.length) return null;
  const { title, scores } =
    subjects.find((subject) => subject.title === picked) ?? subjects[0];
  const hasTabs = subjects.length > 1;
  return (
    <Part title="Test Scores">
      {hasTabs && (
        <Tabs
          tabs={subjects.map(({ title }) => ({ key: title, label: title }))}
          active={title}
          onPress={setPicked}
        />
      )}
      <ScoreChart
        key={title}
        title={hasTabs ? undefined : title}
        scores={scores}
      />
    </Part>
  );
};

const ToFix = ({ tricks }: { tricks: TrickSummary[] }) => (
  <Part title="Missed Lately">
    {tricks.length ? (
      <>
        <Text className="-mt-1.5 text-[15px] text-soft">
          Practice one to take it off the list.
        </Text>
        <TricksToFix tricks={tricks} />
      </>
    ) : (
      <View className="rounded-[18px] bg-pale p-4">
        <Text className="leading-[22px]">
          Nothing right now. Topics you miss in a quiz or a test show up here.
        </Text>
      </View>
    )}
  </Part>
);

/** How much of each tab of Learn is done. Its drawers say the rest. */
const TopicsDone = ({ families }: { families: FamilyWithTricks[] }) => (
  <View className="rounded-[18px] border border-line bg-card px-4 py-2">
    {LEARN_TABS.map((tab) => {
      const own = families.filter((family) => family.tab === tab);
      const { count, done } = countTopics(own);
      if (!count) return null;
      return (
        <View key={tab} className="min-h-10 flex-row items-center gap-3">
          <Text className="w-[136px] leading-5 font-semibold">
            {TAB_NAMES[tab]}
          </Text>
          <View className="flex-1">
            <DoneBar count={count} done={done} />
          </View>
          <Text className="min-w-[60px] text-right text-[15px] text-soft">
            {done} of {count}
          </Text>
        </View>
      );
    })}
  </View>
);

const Quizzes = () => {
  const { data: quizzes } = usePracticeQuizScores();
  if (!quizzes?.data.length) return null;
  return (
    <Part title="Quizzes">
      <ScoreList latest={3} />
    </Part>
  );
};

const countTopics = (families: FamilyWithTricks[]) => ({
  count: families.reduce((sum, { tricks }) => sum + tricks.length, 0),
  done: families.reduce((sum, { done }) => sum + done, 0),
});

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
  const hasTopBar = useTopBar();
  const { session } = useSession();
  const { families = [] } = useFamilies();
  const toFix = progress && tricksToFix(progress, tricks);
  const { count, done } = countTopics(families);
  const { data: quizzes } = usePracticeQuizScores();
  // Two columns only where both have something in them.
  const hasColumns =
    wide &&
    !!progress &&
    (!!quizzes?.data.length || subjectsWith(progress).length > 0);

  return (
    <BandPage
      isSection
      width={hasColumns ? "max-w-[1040px]" : undefined}
      panel={
        <View className="gap-3">
          <View className="min-h-11 flex-row items-center">
            <Text
              role="heading"
              aria-level={1}
              className="flex-1 text-[25px] leading-8 tracking-tight text-ink font-bold"
            >
              {progress
                ? `${progress.name.split(" ")[0]}’s Progress`
                : "Progress"}
            </Text>
            {!hasTopBar && (
              <AccountButton color="#121014" className="-mr-2.5" />
            )}
          </View>
          <BigCount
            count={done}
            lines={[`of ${count.toString()} topics`, "done"]}
          />
        </View>
      }
    >
      <View className={hasColumns ? "flex-row items-start gap-8" : "gap-7"}>
        <View className={hasColumns ? "flex-1 gap-7" : "gap-7"}>
          {!session ? (
            <Notice
              text="Sign up to see your progress on any device."
              action="Sign Up"
              onPress={() => {
                router.navigate(ACCOUNT);
              }}
            />
          ) : onRetry ? (
            <Notice
              text="Your test scores didn’t load."
              action="Try Again"
              onPress={onRetry}
            />
          ) : (
            !progress &&
            !done && (
              <Notice
                text="Pass a topic’s quiz, and it counts here."
                action="See Topics"
                onPress={() => {
                  router.navigate("/");
                }}
              />
            )
          )}
          {families.length > 0 && <TopicsDone families={families} />}
          {toFix && <ToFix tricks={toFix} />}
        </View>
        {session && (
          <View className={hasColumns ? "flex-1 gap-7" : "gap-7"}>
            {progress && <Scores progress={progress} />}
            <Quizzes />
          </View>
        )}
      </View>
    </BandPage>
  );
}
