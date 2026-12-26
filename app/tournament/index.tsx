import { ReactNode } from "react";
import { Tournament, useTournaments } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { TestCard } from "~/components/screens/tournament/TestCard";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { SplitPagePlaceholder } from "~/components/ui/Placeholders";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useNow from "~/hooks/use-now";
import useWideScreen from "~/hooks/use-wide-screen";
import {
  competitionDay,
  datesOf,
  day,
  dayAndHour,
  gradesOf,
  hour,
  hours,
  LEVELS,
  SUBJECTS,
  testsFor,
} from "~/lib/tournament";
import { cn } from "~/lib/utils";
import { Link, useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { Platform, Pressable, View } from "react-native";

const INK = "#121014";

const Heading = ({ children }: { children: string }) => (
  <Text role="heading" aria-level={2} className="text-xl font-bold">
    {children}
  </Text>
);

const Step = ({
  number,
  title,
  text,
}: {
  number: number;
  title: string;
  text: string;
}) => (
  <View className="flex-row gap-4">
    <View className="h-9 w-9 items-center justify-center rounded-xl bg-coral">
      <Text className="text-ink font-bold">{number}</Text>
    </View>
    <View className="flex-1">
      <Text className="text-[17px] font-semibold">{title}</Text>
      <Text className="text-[15px] leading-[21px] text-soft">{text}</Text>
    </View>
  </View>
);

/** What is on the tests, how long they take and that there is a score. */
const aboutTests = (tests: Tournament[]) => {
  const score = "Your score comes right away.";
  if (tests.length === 1) {
    const [{ subject, questions }] = tests;
    return subject === "math"
      ? `${questions.toString()} questions with five choices, without a calculator. ${score}`
      : `${questions.toString()} questions such as 25 × 32, solved in your head. ${score}`;
  }
  const lines = tests.map((test) => {
    const { subject, questions, minutes } = test;
    const start =
      subject === "math"
        ? `General math, for grades ${gradesOf([test.level])}: ${questions.toString()} questions with five choices`
        : `Number sense: ${questions.toString()} questions such as 25 × 32`;
    return `${start} in ${minutes.toString()} minutes. Start by ${hour(test.closes_at)}.`;
  });
  return [...lines, `No calculators. ${score}`].join("\n");
};

/** What a parent wants to know before signing up. */
const SignUpNotes = ({ isSeveral }: { isSeveral: boolean }) => (
  <View className="gap-2">
    <Text className="leading-6">
      {isSeveral && "Sign up once for all dates. "}
      We email you a code, and entering it gives your permission.
    </Text>
    <Text className="leading-6">
      Others see only a first name and initial, such as “Maya P.”, with the
      grade and score.
    </Text>
    <Link href="/support" className="self-start py-2">
      <Text className="underline font-semibold">Ask us a question</Text>
    </Link>
  </View>
);

const ForParents = ({ children }: { children: ReactNode }) => (
  <View className="gap-3">
    <Heading>For parents</Heading>
    {children}
  </View>
);

/** The iPhone app sells nothing, so it can't name a price or lead to one. */
const Membership = () => (
  <View className="gap-3 rounded-[18px] border-2 border-fg bg-pale px-4 py-3.5">
    <View className="flex-row items-center gap-3">
      <View className="flex-1">
        <Text className="text-[17px] font-semibold">
          {Platform.OS === "web" ? "Membership" : "This one is for members"}
        </Text>
        <Text className="text-[15px] leading-[21px] text-soft">
          Practice on what they miss, timed tests and every competition
        </Text>
      </View>
      {Platform.OS === "web" && (
        <Text className="text-2xl font-bold">
          $10 <Text className="text-[15px] font-medium">a month</Text>
        </Text>
      )}
    </View>
    {Platform.OS === "web" && (
      <Link href="/membership" className="self-start py-1">
        <Text className="underline font-semibold">About the membership</Text>
      </Link>
    )}
  </View>
);

/** Apple wants the rules in the app, and that they say it has no part in this (rule 5.3.2). */
const Rules = ({ grades }: { grades: string }) => (
  <View className="gap-3">
    <Heading>Rules</Heading>
    <Text className="leading-6">
      NumBlitz runs these competitions, for students in grades {grades}. Each
      student takes a test once, alone, without help or a calculator. The
      highest score wins. In a tie, fewer mistakes rank higher. There are no
      prizes.
    </Text>
    <Text className="leading-6">
      Apple is not a sponsor and is not involved in any way.
    </Text>
  </View>
);

/** One tournament of the student's, with what to do next. */
const Test = ({
  tournament,
  title,
  about = `${tournament.subject === "math" ? SUBJECTS.math : LEVELS[tournament.level]} test`,
  member,
}: {
  tournament: Tournament;
  title: string;
  /** Stands below the title until the test is started. */
  about?: string;
  member: boolean;
}) => {
  const router = useRouter();
  const now = useNow();
  const { id, entry } = tournament;
  const [opens, closes] = [tournament.opens_at, tournament.closes_at];
  const isStarted = !!entry && !entry.finished;
  const isOpen = now >= Date.parse(opens) && now < Date.parse(closes);

  const action = entry?.finished ? (
    <Button
      small
      look="outline"
      onPress={() => {
        router.push(`/tournament/results?entry=${entry.id}`);
      }}
    >
      See results
    </Button>
  ) : tournament.members_only && !member && !isStarted ? (
    <Text className="text-[15px] text-soft">For members</Text>
  ) : isOpen || isStarted ? (
    <Button
      small
      onPress={() => {
        router.push(`/tournament/test?contest=${id}`);
      }}
    >
      {isStarted ? "Go on" : "Start"}
    </Button>
  ) : (
    <Text className="text-[15px] text-soft">
      {now < Date.parse(opens) ? `Opens ${dayAndHour(opens)}` : "Not taken"}
    </Text>
  );

  return (
    <TestCard
      title={title}
      note={
        isStarted
          ? "The clock is running"
          : entry?.finished
            ? `${(entry.score ?? 0).toString()} points`
            : about
      }
    >
      {action}
    </TestCard>
  );
};

export default function TournamentScreen() {
  const router = useRouter();
  const wide = useWideScreen();
  const goBack = useGoBack("/");
  const { session, loading } = useSession();
  const { data, isError, refetch } = useTournaments();
  const now = useNow();

  if (!data || loading) {
    return (
      <View className="flex-1 bg-page">
        <Loading failed={isError} onRetry={() => void refetch()}>
          <SplitPagePlaceholder />
        </Loading>
      </View>
    );
  }

  // The one to show is the next to end, or else the newest that has ended.
  const byTime = [...data.contests].sort(
    (a, b) => Date.parse(a.closes_at) - Date.parse(b.closes_at),
  );
  const shown =
    byTime.find((x) => Date.parse(x.results_at) > now) ?? byTime.at(-1);
  const current = byTime.filter((x) => x.opens_at === shown?.opens_at);
  const past = byTime
    .filter(
      (x) =>
        !!shown &&
        Date.parse(x.opens_at) < Date.parse(shown.opens_at) &&
        x.entry?.finished,
    )
    .reverse();
  const { student } = data;
  const own = testsFor(current);
  // Everyone else reads about one test of each subject: the levels differ only in their questions.
  const tests = own.length
    ? own
    : testsFor(current.map((x) => ({ ...x, entry: null, suits: true })));
  const isMath = [...tests, ...byTime].some((x) => x.subject === "math");

  const header = (
    <View className="-ml-2 flex-row">
      <IconButton
        icon={ChevronLeft}
        label="Back"
        color={INK}
        onPress={goBack}
      />
    </View>
  );
  const title = (
    <Text
      role="heading"
      aria-level={1}
      className="text-[33px] leading-[38px] tracking-tight text-ink font-bold"
    >
      Virtual {isMath ? "math" : "number sense"} competitions
    </Text>
  );

  if (!shown) {
    return (
      <SplitPage
        panel={
          <View className="gap-3">
            {header}
            {title}
          </View>
        }
      >
        <Text className="text-lg">No competition is planned right now.</Text>
      </SplitPage>
    );
  }

  const isOver = tests.every((x) => Date.parse(x.closes_at) <= now);
  const look = wide ? "ink" : "strong";
  const later = byTime.filter(
    (x) => Date.parse(x.opens_at) > Date.parse(shown.opens_at),
  );
  const isFree = ![...current, ...later].some((x) => x.members_only);
  const grades = gradesOf([...current, ...later].map(({ level }) => level));
  const canSignUp = !student && data.open;
  const needsMembership = tests.some((x) => x.members_only) && !data.member;
  const hello = student ? `Hi, ${student.name.split(" ")[0]}!` : "";
  return (
    <SplitPage
      onRefresh={() => void refetch()}
      panel={
        <View className="gap-3">
          {header}
          {title}
          <Text className="text-[17px] leading-6 text-ink">
            <Text className="text-[17px] text-ink font-bold">
              {hours(shown)}
            </Text>
            {isOver
              ? "\nThis one has closed."
              : tests.length > 1
                ? "\nTake one test or both, at home on a phone, tablet or computer."
                : `\nIt takes ${tests[0].minutes.toString()} minutes, at home on a phone, tablet or computer. Start by ${hour(tests[0].closes_at)}.`}
          </Text>
          {later.length > 0 && (
            <Text className="text-[17px] leading-6 text-ink font-bold">
              Next: {competitionDay(later[0].opens_at)}
            </Text>
          )}
          {canSignUp && (
            <Text className="self-start rounded-xl bg-ink px-3 py-1.5 text-[17px] text-coral font-semibold">
              {isFree ? "Free for" : "For"} grades {grades}
            </Text>
          )}
        </View>
      }
      footer={
        canSignUp ? (
          <View className="gap-1">
            <Button
              look={look}
              onPress={() => {
                router.push("/tournament/join");
              }}
            >
              Sign up
            </Button>
            {!session && (
              <Pressable
                role="link"
                className="h-11 items-center justify-center active:opacity-60"
                onPress={() => {
                  router.push("/tournament/sign-in");
                }}
              >
                <Text className={cn("font-semibold", wide && "text-ink")}>
                  Already signed up? Sign in
                </Text>
              </Pressable>
            )}
          </View>
        ) : null
      }
    >
      <View className="gap-7">
        {student &&
          (own.length > 1 ? (
            <View className="gap-3">
              <Heading>{hello}</Heading>
              {own.map((tournament) => (
                <Test
                  key={tournament.id}
                  tournament={tournament}
                  title={SUBJECTS[tournament.subject]}
                  about={`${tournament.minutes.toString()} minutes`}
                  member={data.member}
                />
              ))}
            </View>
          ) : own.length ? (
            <Test tournament={own[0]} title={hello} member={data.member} />
          ) : (
            <Text className="text-lg">
              There is no test for grade {student.grade} this time.
            </Text>
          ))}
        <View className="gap-4">
          <Step
            number={1}
            title={tests.length > 1 ? "Two timed tests" : "One timed test"}
            text={aboutTests(tests)}
          />
          <Step
            number={2}
            title="See your rank"
            text={`By grade, once it ends ${dayAndHour(shown.results_at)}`}
          />
          <Step
            number={3}
            title="Learn from it"
            text="Then go over your misses, with the answers and the tricks"
          />
        </View>
        {data.free_until ? (
          <Text className="text-soft">
            Your free membership lasts until {day(data.free_until)}.
          </Text>
        ) : (
          (needsMembership || canSignUp) && (
            <ForParents>
              {canSignUp && <SignUpNotes isSeveral={later.length > 0} />}
              {needsMembership && <Membership />}
            </ForParents>
          )
        )}
        {past.length > 0 && (
          <View className="gap-3">
            <Heading>Before</Heading>
            {past.map((tournament) => (
              <Test
                key={tournament.id}
                tournament={tournament}
                title={datesOf(tournament)}
                member={data.member}
              />
            ))}
          </View>
        )}
        {Platform.OS !== "web" && <Rules grades={grades} />}
      </View>
    </SplitPage>
  );
}
