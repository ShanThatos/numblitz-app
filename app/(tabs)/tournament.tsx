import { ReactNode } from "react";
import { Tournament, useTournaments } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { TestCard } from "~/components/screens/tournament/TestCard";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { StepsPlaceholder } from "~/components/ui/Placeholders";
import { Text } from "~/components/ui/Text";
import useNow from "~/hooks/use-now";
import useWideScreen from "~/hooks/use-wide-screen";
import {
  competitionDay,
  datesOf,
  day,
  dayAndHour,
  daysOf,
  gradesOf,
  hour,
  LEVELS,
  SUBJECTS,
  takenBefore,
  testsFor,
  timesOf,
} from "~/lib/tournament";
import { cn } from "~/lib/utils";
import { Link, useRouter } from "expo-router";
import { Platform, Pressable, View } from "react-native";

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

/** What is on a test, how long it takes and who takes it. */
const aboutTest = (test: Tournament, competition: Tournament[]) => {
  const { subject, questions, minutes, closes_at: closes } = test;
  const levels = competition
    .filter((x) => x.subject === subject)
    .map((x) => x.level);
  const kind =
    subject === "math" ? "with five choices" : "such as 25\u00A0×\u00A032";
  return `Grades ${gradesOf(levels)}. ${questions.toString()} questions ${kind}, in ${minutes.toString()} minutes. Start by ${hour(closes)}.`;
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
  const isAhead = now < Date.parse(opens);
  const isOpen = !isAhead && now < Date.parse(closes);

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
    // The day it opens is too long to stand beside the title, so it is the note.
    !isAhead && <Text className="text-[15px] text-soft">Not taken</Text>
  );

  return (
    <TestCard
      title={title}
      note={
        isStarted
          ? "The clock is running"
          : entry?.finished
            ? `${(entry.score ?? 0).toString()} points`
            : isAhead
              ? `Opens ${dayAndHour(opens)}`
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
  const { session, loading } = useSession();
  const { data, isError, refetch } = useTournaments();
  const now = useNow();

  if (!data || loading) {
    return (
      <SectionPage title="Compete">
        <Loading failed={isError} onRetry={() => void refetch()}>
          <StepsPlaceholder />
        </Loading>
      </SectionPage>
    );
  }

  // The one to show is the next to end, or else the newest that has ended.
  const byTime = [...data.contests].sort(
    (a, b) => Date.parse(a.closes_at) - Date.parse(b.closes_at),
  );
  const shown =
    byTime.find((x) => Date.parse(x.results_at) > now) ?? byTime.at(-1);
  const current = byTime.filter((x) => x.opens_at === shown?.opens_at);
  const { student } = data;
  const own = testsFor(current);
  // Everyone else reads about one test of each subject: the levels differ only in their questions.
  const tests = own.length
    ? own
    : testsFor(current.map((x) => ({ ...x, entry: null, suits: true })));
  const isOver = tests.every((x) => Date.parse(x.closes_at) <= now);
  const later = byTime.filter(
    (x) => !!shown && Date.parse(x.opens_at) > Date.parse(shown.opens_at),
  );
  const isFree = ![...current, ...later].some((x) => x.members_only);
  const grades = gradesOf([...current, ...later].map(({ level }) => level));
  const canSignUp = !student && data.open;
  const needsMembership = tests.some((x) => x.members_only) && !data.member;

  if (!shown) {
    return (
      <SectionPage title="Compete" onRefresh={() => void refetch()}>
        <Text className="text-lg">No competition is planned right now.</Text>
      </SectionPage>
    );
  }

  const { latest, earlier } = takenBefore(byTime, shown);
  // The email about the results leads here, so they are near the top until the next one opens.
  const isBetween = now < Date.parse(shown.opens_at);
  const before = isBetween ? earlier : [...latest, ...earlier];
  const results = (tests: Tournament[]) =>
    tests.map((tournament) => (
      <Test
        key={tournament.id}
        tournament={tournament}
        title={datesOf(tournament)}
        member={data.member}
      />
    ));
  const nextDays = daysOf(later).slice(0, 3);
  const card = (
    <View className={cn("gap-3 rounded-[20px] bg-coral", wide ? "p-6" : "p-4")}>
      <View className="gap-1">
        <Text className="text-[15px] text-ink font-semibold">
          Virtual math competition
        </Text>
        <Text
          role="heading"
          aria-level={2}
          className={cn(
            "tracking-tight text-ink font-bold",
            wide ? "text-[32px] leading-10" : "text-[25px] leading-8",
          )}
        >
          {competitionDay(shown.opens_at)}
        </Text>
        <Text className="leading-[23px] text-ink">
          {isOver
            ? "This one has closed."
            : `${timesOf(shown)}, at home.${isFree ? " Free." : ""}`}
        </Text>
      </View>
      <View className="rounded-[14px] bg-[#fff] px-3.5 py-1">
        {tests.map((test, i) => (
          <View
            key={test.id}
            className={cn("py-2.5", i > 0 && "border-t border-[#FBDDD6]")}
          >
            <Text className="text-[17px] text-ink font-semibold">
              {SUBJECTS[test.subject]}
            </Text>
            <Text className="text-[15px] leading-[21px] text-[#5E4B47]">
              {aboutTest(test, current)}
            </Text>
          </View>
        ))}
      </View>
      {canSignUp && (
        <View>
          <Button
            look="ink"
            onPress={() => {
              router.push("/tournament/join");
            }}
          >
            Sign up
          </Button>
          {!session && (
            <Pressable
              role="link"
              className="-mb-2 h-11 items-center justify-center active:opacity-60"
              onPress={() => {
                router.push("/tournament/sign-in");
              }}
            >
              <Text className="text-ink font-semibold">
                Already signed up? Sign in
              </Text>
            </Pressable>
          )}
        </View>
      )}
      {nextDays.length > 0 && (
        <Text className="text-center text-[15px] leading-[21px] text-ink font-semibold">
          {`Next: ${nextDays.join(", ")}`}
        </Text>
      )}
    </View>
  );

  const hello = student ? `Hi, ${student.name.split(" ")[0]}!` : "";
  const ownTests = student && (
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
      {!own.length && (
        <Text className="text-lg">
          There is no test for grade {student.grade} this time.
        </Text>
      )}
    </View>
  );

  return (
    <SectionPage title="Compete" onRefresh={() => void refetch()}>
      <View className={wide ? "flex-row items-start gap-11" : "gap-6"}>
        <View className={wide ? "w-[520px] gap-6" : "gap-6"}>
          {/* On the day itself the student's own tests come first. */}
          {ownTests}
          {isBetween && latest.length > 0 && (
            <View className="gap-3">
              <Heading>Your last results</Heading>
              {results(latest)}
            </View>
          )}
          {card}
        </View>
        <View className={wide ? "max-w-[560px] flex-1 gap-7" : "gap-7"}>
          <View className="gap-4">
            <Heading>How it works</Heading>
            <Step
              number={1}
              title={
                tests.length > 1 ? "Take one test or both" : "Take the test"
              }
              text="On a phone, tablet or computer, without a calculator. Your score comes right away."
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
          {before.length > 0 && (
            <View className="gap-3">
              <Heading>Before</Heading>
              {results(before)}
            </View>
          )}
          {Platform.OS !== "web" && <Rules grades={grades} />}
        </View>
      </View>
    </SectionPage>
  );
}
