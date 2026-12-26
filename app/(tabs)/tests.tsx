import { useMembership } from "~/api/membership";
import { PracticeTests, useProgress } from "~/api/progress";
import { useSession } from "~/components/contexts/session";
import { PracticeTest } from "~/components/screens/progress/PracticeTest";
import { TestScores } from "~/components/screens/progress/TestScores";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { LinkRows } from "~/components/ui/LinkRows";
import { StepsPlaceholder } from "~/components/ui/Placeholders";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { Platform, View } from "react-native";

const Heading = ({ children }: { children: string }) => (
  <Text role="heading" aria-level={2} className="text-xl font-bold">
    {children}
  </Text>
);

const Scores = ({
  title,
  tests,
}: { title: string } & Pick<PracticeTests, "tests">) =>
  tests.length > 0 && (
    <TestScores
      title={title}
      tests={tests.map((test) => ({ ...test, at: test.started_at }))}
    />
  );

/** Timed practice for members, and tests on paper for everyone. */
export default function TestsScreen() {
  const wide = useWideScreen();
  const { session, loading } = useSession();
  const { data: progress, isError } = useProgress();
  const { data: membership } = useMembership();

  const member = session && progress?.member ? progress : undefined;
  const isWaiting = loading || (!!session && !progress && !isError);
  const math = member?.math_practice;

  return (
    <SectionPage title="Tests">
      {isWaiting ? (
        <StepsPlaceholder />
      ) : (
        <View className={wide ? "flex-row items-start gap-11" : "gap-7"}>
          <View className={wide ? "max-w-[620px] flex-1 gap-7" : "gap-7"}>
            {member ? (
              <View className="gap-2.5">
                <Heading>Timed practice</Heading>
                <PracticeTest
                  {...member.practice}
                  title="Number sense"
                  page="/tournament/practice"
                />
                {math && (
                  <PracticeTest
                    {...math}
                    title="General math"
                    page="/tournament/math-practice"
                  />
                )}
              </View>
            ) : (
              <View className="gap-2.5">
                <Heading>Online</Heading>
                <LinkRows
                  rows={[
                    {
                      title: "A real test every Saturday",
                      note: "Timed, graded and ranked by grade",
                      href: "/tournament",
                    },
                    // Nobody sees this until the membership is on.
                    ...(Platform.OS === "web" && membership?.is_on
                      ? [
                          {
                            title: "Timed practice any day",
                            note: "Part of the membership",
                            href: "/membership" as const,
                          },
                        ]
                      : []),
                  ]}
                />
              </View>
            )}
            {/* The app can't save the files. */}
            {Platform.OS === "web" && (
              <View className="gap-2.5">
                <Heading>For teachers</Heading>
                <LinkRows
                  rows={[
                    {
                      title: "Print new tests",
                      note: "Number sense and general math, with an answer key and solutions",
                      href: "/teachers",
                    },
                  ]}
                />
              </View>
            )}
          </View>
          {member && (
            <View className={wide ? "flex-1 gap-7" : "gap-7"}>
              <Scores
                title={math ? "Number sense scores" : "Your scores"}
                tests={member.practice.tests}
              />
              {math && (
                <Scores title="General math scores" tests={math.tests} />
              )}
            </View>
          )}
        </View>
      )}
    </SectionPage>
  );
}
