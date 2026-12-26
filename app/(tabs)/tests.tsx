import { useState } from "react";
import { useMembership } from "~/api/membership";
import { useProgress } from "~/api/progress";
import { useSession } from "~/components/contexts/session";
import { PracticeTest } from "~/components/screens/progress/PracticeTest";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { Button } from "~/components/ui/Button";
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

/** More would push the rest of the page out of sight. */
const SHOWN = 5;

/** Each opens its questions, answers and solutions. */
const PastTests = ({
  tests,
}: {
  tests: { entry: string; subject: string; at: string; score: number }[];
}) => {
  const [isAll, setIsAll] = useState(false);
  const shown = isAll ? tests : tests.slice(0, SHOWN);
  return (
    <View className="gap-2.5">
      <Heading>Past practice tests</Heading>
      <LinkRows
        rows={shown.map(({ entry, subject, at, score }) => ({
          key: entry,
          title: subject,
          note: DateTime.fromISO(at).toFormat("LLLL d, h:mm a"),
          value: `${score.toString()} points`,
          href: `/tournament/results?entry=${entry}`,
        }))}
      />
      {tests.length > shown.length && (
        <Button
          look="outline"
          onPress={() => {
            setIsAll(true);
          }}
        >
          {`Show all ${tests.length.toString()}`}
        </Button>
      )}
      <Text className="text-[15px] text-soft">
        Your competition tests are under{" "}
        <Link href="/tournament" className="text-fg underline font-semibold">
          Compete
        </Link>
        .
      </Text>
    </View>
  );
};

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
    .map(({ started_at: at, ...test }) => ({ ...test, at }))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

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
              <View className="gap-2.5">
                <Heading>Virtual competitions</Heading>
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
            {!wide && past.length > 0 && <PastTests tests={past} />}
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
              <PastTests tests={past} />
            </View>
          )}
        </View>
      )}
    </SectionPage>
  );
}
