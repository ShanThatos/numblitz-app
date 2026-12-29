import { ReactNode } from "react";
import { useProfile } from "~/api/profile";
import { Tournament, useTournaments } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { PastTests } from "~/components/screens/tournament/PastTests";
import { TestCard } from "~/components/screens/tournament/TestCard";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { StepsPlaceholder } from "~/components/ui/Placeholders";
import { Text } from "~/components/ui/Text";
import useNow from "~/hooks/use-now";
import useWideScreen from "~/hooks/use-wide-screen";
import {
  datesOf,
  dayAndHour,
  gradesOf,
  lastStart,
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

/** The grades that take a test, whichever level it is for. */
const gradesFor = ({ subject }: Tournament, competition: Tournament[]) =>
  gradesOf(
    competition.filter((x) => x.subject === subject).map((x) => x.level),
  );

/** A name as the first word of a sentence. */
const sentence = (name: string) => name[0] + name.slice(1).toLowerCase();

/** "Number sense takes 10 minutes, and general math 40." */
const howLong = (tests: Tournament[]) => {
  const [first, second] = tests.map(({ subject, minutes }) => ({
    name: SUBJECTS[subject],
    minutes: minutes.toString(),
  })) as [
    { name: string; minutes: string },
    { name: string; minutes: string }?,
  ];
  return second
    ? `${sentence(first.name)} takes ${first.minutes}\u00A0minutes, and ${second.name.toLowerCase()} ${second.minutes}.`
    : `It takes ${first.minutes}\u00A0minutes.`;
};

/** What a parent wants to know before registering. */
const RegisterNotes = ({ isSeveral }: { isSeveral: boolean }) => (
  <View className="gap-2">
    <Text className="leading-6">
      {isSeveral &&
        "There’s a competition every week, and you register only once. "}
      We’ll email you a code. Enter it to give your permission.
    </Text>
    <Text className="leading-6">
      Others see only a first name and initial, such as “Maya P.”, with the
      grade and score.
    </Text>
    <Link href="/support" className="self-start py-2">
      <Text className="underline font-semibold">Contact Us</Text>
    </Link>
  </View>
);

const ForParents = ({ children }: { children: ReactNode }) => (
  <View className="gap-3">
    <Heading>For Parents</Heading>
    {children}
  </View>
);

/** The way in for everyone who isn't a member. The iPhone app sells nothing, so it leads nowhere there. */
const ForMembers = ({ isSignedIn }: { isSignedIn: boolean }) => {
  const router = useRouter();
  const signIn = () => {
    router.push("/tournament/sign-in");
  };
  return (
    <View className="gap-3">
      <Text className="text-[17px] leading-6 text-ink font-semibold">
        {Platform.OS === "web"
          ? "Competitions come with a NumBlitz membership."
          : "Competitions are for members."}
      </Text>
      {Platform.OS === "web" ? (
        <View>
          <Button
            look="deep"
            onPress={() => {
              router.push("/membership");
            }}
          >
            See the Membership
          </Button>
          {!isSignedIn && (
            <Pressable
              role="link"
              className="-mb-2 h-11 items-center justify-center active:opacity-60"
              onPress={signIn}
            >
              <Text className="text-ink font-semibold">
                Already a member?{" "}
                <Text className="text-ink underline font-semibold">
                  Sign in
                </Text>
              </Text>
            </Pressable>
          )}
        </View>
      ) : (
        !isSignedIn && (
          <Button look="deep" onPress={signIn}>
            Sign In
          </Button>
        )
      )}
    </View>
  );
};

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
  about,
  member,
}: {
  tournament: Tournament;
  title: string;
  /** Stands below the title while the test can be started. */
  about: string;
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
      See Results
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
      {isStarted ? "Continue" : "Start"}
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
              : isOpen
                ? about
                : "Closed"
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
  const profile = useProfile();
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
  const grades = gradesOf([...current, ...later].map(({ level }) => level));
  const needsMembership = tests.some((x) => x.members_only) && !data.member;
  const canRegister = !student && data.open && !needsMembership;
  // An account comes first. Once it has a student, the button says who is next.
  const [newStudent] = profile.data?.data.full_name?.trim().split(" ") ?? [];

  if (!shown) {
    return (
      <SectionPage title="Compete" onRefresh={() => void refetch()}>
        <Text className="text-lg">No competition is planned right now.</Text>
      </SectionPage>
    );
  }

  const past = takenBefore(byTime, shown).map((x) => ({
    entry: x.entry.id,
    subject: SUBJECTS[x.subject],
    date: datesOf(x),
    score: x.entry.score ?? 0,
  }));
  // The email about the results leads here, so they are near the top until the next one opens.
  const isBetween = now < Date.parse(shown.opens_at);

  const card = (
    <View className={cn("gap-3 rounded-[20px] bg-coral", wide ? "p-6" : "p-4")}>
      <View className="gap-1">
        <Text className="text-[15px] text-ink font-semibold">
          Virtual Math Competition
        </Text>
        <Text
          role="heading"
          aria-level={2}
          className={cn(
            "tracking-tight text-ink font-bold",
            wide ? "text-[32px] leading-10" : "text-[25px] leading-8",
          )}
        >
          {datesOf(shown)}
        </Text>
        <Text className="leading-[23px] text-ink">
          {isOver
            ? now >= Date.parse(shown.results_at)
              ? "This competition is over. Results are out."
              : "This competition is over."
            : timesOf(shown)}
        </Text>
      </View>
      {!isOver && (
        <View>
          {tests.map((test) => (
            <View
              key={test.id}
              className="flex-row justify-between gap-3 border-t border-[rgba(18,16,20,0.2)] py-2.5"
            >
              <Text className="text-[17px] text-ink font-semibold">
                {SUBJECTS[test.subject]}
              </Text>
              <Text className="text-[17px] text-ink">
                Grades {gradesFor(test, current)}
              </Text>
            </View>
          ))}
        </View>
      )}
      {needsMembership && <ForMembers isSignedIn={!!session} />}
      {canRegister && (
        <View>
          <Button
            look="deep"
            onPress={() => {
              router.push(
                session ? "/tournament/join" : "/tournament/sign-in?new=1",
              );
            }}
          >
            {newStudent ? `Register ${newStudent}` : "Register"}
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
                Already registered?{" "}
                <Text className="text-ink underline font-semibold">
                  Sign in
                </Text>
              </Text>
            </Pressable>
          )}
        </View>
      )}
      {student && !needsMembership && isBetween && own.length > 0 && (
        <Text className="text-[17px] leading-6 text-ink font-semibold">
          {`${student.name.split(" ")[0]} is registered.`}
        </Text>
      )}
    </View>
  );

  // Before it opens, the coral card says all there is to say.
  const ownTests = student && (!isBetween || !own.length) && (
    <View className="gap-3">
      <Heading>{`${student.name.split(" ")[0]}’s Tests`}</Heading>
      {own.map((tournament) => (
        <Test
          key={tournament.id}
          tournament={tournament}
          title={SUBJECTS[tournament.subject]}
          about={`Start by ${lastStart(tournament)}`}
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
          {/* While it is open, the student's own tests come first. */}
          {ownTests}
          {isBetween && past.length > 0 && (
            <PastTests title="Past Competitions" tests={past} shown={2} />
          )}
          {card}
        </View>
        <View className={wide ? "max-w-[560px] flex-1 gap-7" : "gap-7"}>
          {now < Date.parse(shown.results_at) && (
            <View className="gap-4">
              <Heading>How It Works</Heading>
              <Step
                number={1}
                title={
                  tests.length > 1 ? "Take One Test or Both" : "Take the Test"
                }
                text={`At home, on any device, with no calculator. ${howLong(tests)}`}
              />
              <Step
                number={2}
                title="See Your Score and Rank"
                text={`You get your score right away. Ranks for each grade come out ${dayAndHour(shown.results_at)}.`}
              />
              <Step
                number={3}
                title="Go Over Your Test"
                text="See every question with its answer, and how to solve it."
              />
            </View>
          )}
          {canRegister && (
            <ForParents>
              <RegisterNotes isSeveral={later.length > 0} />
            </ForParents>
          )}
          {!isBetween && past.length > 0 && (
            <PastTests title="Past Competitions" tests={past} />
          )}
          {Platform.OS !== "web" && <Rules grades={grades} />}
        </View>
      </View>
    </SectionPage>
  );
}
