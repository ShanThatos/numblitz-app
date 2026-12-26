import { ComponentProps } from "react";
import { useMembership } from "~/api/membership";
import { useProgress } from "~/api/progress";
import { useSession } from "~/components/contexts/session";
import { PracticeTest } from "~/components/screens/progress/PracticeTest";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { PastTests } from "~/components/screens/tournament/PastTests";
import { LinkRows } from "~/components/ui/LinkRows";
import { StepsPlaceholder } from "~/components/ui/Placeholders";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { Link } from "expo-router";
import { DateTime } from "luxon";
import { Platform, View } from "react-native";

const Heading = ({ children }: { children: string }) => (
  <Text role="heading" aria-level={2} className="text-xl font-bold">
    {children}
  </Text>
);

/** The practice tests, and where to find the others. */
const PastPracticeTests = (
  props: Pick<ComponentProps<typeof PastTests>, "tests">,
) => (
  <View className="gap-2.5">
    <PastTests title="Past practice tests" {...props} />
    <Text className="text-[15px] text-soft">
      Your competition tests are under{" "}
      <Link href="/tournament" className="text-fg underline font-semibold">
        Compete
      </Link>
      .
    </Text>
  </View>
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

  const past = [
    ...(member?.practice.tests ?? []).map((x) => ({
      ...x,
      subject: "Number sense",
    })),
    ...(math?.tests ?? []).map((x) => ({ ...x, subject: "General math" })),
  ]
    .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
    .map(({ started_at: at, ...test }) => ({
      ...test,
      date: DateTime.fromISO(at).toFormat("LLLL d, h:mm a"),
    }));

  return (
    <SectionPage title="Tests">
      {isWaiting ? (
        <StepsPlaceholder />
      ) : (
        <View className={wide ? "flex-row items-start gap-11" : "gap-7"}>
          <View className={wide ? "max-w-[620px] flex-1 gap-7" : "gap-7"}>
            {member ? (
              <View className="gap-2.5">
                <Heading>Virtual practice tests</Heading>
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
              <>
                <View className="gap-2.5">
                  <Heading>Virtual competitions</Heading>
                  <LinkRows
                    rows={[
                      {
                        title: "Saturday competitions",
                        note: "Timed, graded and ranked by grade",
                        href: "/tournament",
                      },
                    ]}
                  />
                </View>
                {/* Nobody sees this until the membership is on. */}
                {Platform.OS === "web" && membership?.is_on && (
                  <View className="gap-2.5">
                    <Heading>Virtual practice tests</Heading>
                    <LinkRows
                      rows={[
                        {
                          title: "Practice any day",
                          note: "For members",
                          href: "/membership",
                        },
                      ]}
                    />
                  </View>
                )}
              </>
            )}
            {!wide && past.length > 0 && <PastPracticeTests tests={past} />}
            {/* The app can't save the files. */}
            {Platform.OS === "web" && (
              <View className="gap-2.5">
                <Heading>Print new tests</Heading>
                <LinkRows
                  rows={[
                    {
                      title: "Number sense and general math",
                      note: "PDFs with an answer key and solutions",
                      href: "/teachers",
                    },
                  ]}
                />
              </View>
            )}
          </View>
          {wide && past.length > 0 && (
            <View className="flex-1">
              <PastPracticeTests tests={past} />
            </View>
          )}
        </View>
      )}
    </SectionPage>
  );
}
