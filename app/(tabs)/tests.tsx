import { ReactNode } from "react";
import { useCustomQuizzes } from "~/api/customQuizzes";
import { useMaySell } from "~/api/membership";
import { PracticeTests, useProgress } from "~/api/progress";
import { useTricks } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { ForMembers } from "~/components/screens/membership/ForMembers";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { FinishSignUp } from "~/components/screens/student/FinishSignUp";
import { CompetitionBanner } from "~/components/screens/tests/CompetitionBanner";
import { Latest } from "~/components/screens/tests/Latest";
import { practiceRows, quizRows } from "~/components/screens/tests/rows";
import { Button } from "~/components/ui/Button";
import { StepsPlaceholder } from "~/components/ui/Placeholders";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Href, Link, useRouter } from "expo-router";
import { ChevronRight, Lock, Printer } from "lucide-react-native";
import { Platform, Pressable, View } from "react-native";

const CARD = "rounded-[18px] border border-line bg-card";

/** Something to take on screen. Without a membership it leads to what that is. */
const Card = ({
  title,
  note,
  action,
  href,
  isLocked,
}: {
  title: string;
  note: string;
  action: string;
  href: Href;
  isLocked: boolean;
}) => {
  const wide = useWideScreen();
  const colors = useColors();
  const router = useRouter();
  const className = cn(
    CARD,
    "min-h-[72px] flex-row items-center gap-3 px-4 py-2.5",
    wide && "flex-1 py-5 pl-5",
  );
  const words = (
    <View className="flex-1">
      <Text className="text-[19px] font-semibold">{title}</Text>
      <Text className="text-[15px] text-soft">{note}</Text>
    </View>
  );
  if (isLocked)
    return (
      <Pressable
        role="link"
        aria-label={`${title}, for members`}
        className={cn(className, "active:opacity-70")}
        onPress={() => {
          router.push("/membership");
        }}
      >
        {words}
        <Lock size={20} color={colors.soft} />
      </Pressable>
    );
  return (
    <View className={className}>
      {words}
      <Button
        small
        aria-label={`${action}: ${title}`}
        onPress={() => {
          router.push(href);
        }}
      >
        {action}
      </Button>
    </View>
  );
};

/** Where a member goes first who hasn't finished signing up. */
const FINISH = "/parent/ask";

const NUMBER_SENSE = { questions: 80, minutes: 10, running: false };
const MATH = { questions: 50, minutes: 40, running: false };

/** A practice test, made like the ones in competitions. */
const TestCard = ({
  test: { questions, minutes, running },
  ...props
}: {
  title: string;
  test: Pick<PracticeTests, "questions" | "minutes" | "running">;
  href: Href;
  isLocked: boolean;
}) => (
  <Card
    note={
      running
        ? "The clock is running"
        : `${questions.toString()} questions, ${minutes.toString()} minutes`
    }
    action={running ? "Continue" : "Start"}
    {...props}
  />
);

/** The one way to the page for printing, which has the earlier prints too. */
const PrintLink = () => {
  const colors = useColors();
  return (
    <Link href="/teachers" asChild>
      <Pressable
        className={cn(
          CARD,
          "min-h-[60px] flex-row items-center gap-3 py-2.5 pl-4 pr-3 active:opacity-70",
        )}
      >
        <Printer size={23} color={colors.fg} />
        <Text className="flex-1 text-[17px] font-semibold">
          Print Tests and Quizzes
        </Text>
        <ChevronRight size={20} color={colors.soft} />
      </Pressable>
    </Link>
  );
};

/** Beside each other on a laptop, where one alone takes half. */
const Lists = ({ children }: { children: ReactNode[] }) => {
  const wide = useWideScreen();
  const lists = children.filter(Boolean);
  if (!wide) return <>{lists}</>;
  return (
    <View className="flex-row items-start gap-11">
      {[0, 1].map((i) => (
        <View key={i} className="flex-1">
          {lists[i]}
        </View>
      ))}
    </View>
  );
};

/** The weekly competition, what to take on screen, printing, and what was taken before. */
export default function TestsScreen() {
  const wide = useWideScreen();
  const { session, loading } = useSession();
  const { data: progress, isError } = useProgress();
  const { data: quizzes } = useCustomQuizzes();
  const { data: tricks } = useTricks();

  const member = session && progress?.member ? progress : undefined;
  // A member too, but the tests need a parent's yes and a grade.
  const isUnfinished =
    !!session && progress?.member === false && !!progress.needs_student;
  const isWaiting = loading || (!!session && !progress && !isError);
  const isWeb = Platform.OS === "web";
  const maySell = useMaySell();
  const past = practiceRows(member);
  // The app needs a new version for them.
  const saved = member && isWeb ? quizRows(quizzes, tricks) : [];

  return (
    <SectionPage title="Tests">
      <View className={wide ? "gap-7" : "gap-6"}>
        <CompetitionBanner />
        {isWaiting ? (
          <StepsPlaceholder />
        ) : (
          <>
            <View className={wide ? "gap-5" : "gap-3"}>
              {/* Without the membership to sell, the iPhone app can't speak of it. */}
              {(member ?? maySell) && (
                <View className={wide ? "flex-row gap-5" : "gap-3"}>
                  <TestCard
                    title="Number Sense Test"
                    test={member?.practice ?? NUMBER_SENSE}
                    href={isUnfinished ? FINISH : "/tournament/practice"}
                    isLocked={!member && !isUnfinished}
                  />
                  <TestCard
                    title="General Math Test"
                    test={member?.math_practice ?? MATH}
                    href={isUnfinished ? FINISH : "/tournament/math-practice"}
                    isLocked={!member && !isUnfinished}
                  />
                  {isWeb && (
                    <Card
                      title="Custom Quiz"
                      note="Up to 5 topics that you pick"
                      action="Create"
                      href={isUnfinished ? FINISH : "/custom-quiz/new"}
                      isLocked={!member && !isUnfinished}
                    />
                  )}
                </View>
              )}
              {isUnfinished ? (
                <FinishSignUp />
              ) : (
                !member &&
                maySell && (
                  <View
                    className={cn("rounded-[18px] bg-pale p-4", wide && "px-5")}
                  >
                    <ForMembers
                      text={
                        isWeb
                          ? "Practice tests and custom quizzes come with a NumBlitz membership."
                          : "Practice tests come with a NumBlitz membership."
                      }
                      to="/tests"
                      look="quiet"
                    />
                  </View>
                )
              )}
              <PrintLink />
            </View>
            <Lists>
              {saved.length > 0 && (
                <Latest
                  key="quizzes"
                  title="Your Custom Quizzes"
                  rows={saved}
                  all="/custom-quiz/all"
                />
              )}
              {past.length > 0 && (
                <Latest
                  key="tests"
                  title="Past Practice Tests"
                  rows={past}
                  all="/tournament/past"
                />
              )}
            </Lists>
          </>
        )}
      </View>
    </SectionPage>
  );
}
