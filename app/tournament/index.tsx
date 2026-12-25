import {
  Tournament,
  TournamentStudent,
  useTournaments,
} from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useNow from "~/hooks/use-now";
import useWideScreen from "~/hooks/use-wide-screen";
import { dates, dayAndHour, LEVELS } from "~/lib/tournament";
import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";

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

const Membership = () => (
  <View className="gap-3">
    <Heading>For parents</Heading>
    <View className="flex-row items-center gap-3 rounded-[18px] border-2 border-fg bg-pale px-4 py-3.5">
      <View className="flex-1">
        <Text className="text-[17px] font-semibold">Membership</Text>
        <Text className="text-[15px] leading-[21px] text-soft">
          Every tournament, plus practice on what they miss
        </Text>
      </View>
      <Text className="text-2xl font-bold">
        $10 <Text className="text-[15px] font-medium">a month</Text>
      </Text>
    </View>
  </View>
);

const Student = ({
  tournament,
  student,
}: {
  tournament: Tournament;
  student: TournamentStudent;
}) => {
  const router = useRouter();
  const now = useNow();
  const isOpen =
    now >= Date.parse(tournament.opens_at) &&
    now < Date.parse(tournament.closes_at);
  const isStarted = !!student.entry && !student.finished;

  const action = student.finished ? (
    <Button
      small
      look="outline"
      onPress={() => {
        router.push(`/tournament/results?entry=${student.entry ?? ""}`);
      }}
    >
      See results
    </Button>
  ) : isOpen || isStarted ? (
    <Button
      small
      onPress={() => {
        router.push(
          `/tournament/test?contest=${tournament.id}&student=${student.id}`,
        );
      }}
    >
      {isStarted ? "Go on" : "Start"}
    </Button>
  ) : (
    <Text className="text-[15px] text-soft">
      {now < Date.parse(tournament.opens_at)
        ? `Opens ${dayAndHour(tournament.opens_at)}`
        : "Not taken"}
    </Text>
  );

  return (
    <View className="min-h-[68px] flex-row items-center gap-3 rounded-[18px] border border-line bg-card px-4 py-2.5">
      <View className="flex-1">
        <Text className="text-[17px] font-semibold">{student.nickname}</Text>
        <Text className="text-[15px] text-soft">
          {isStarted
            ? "The clock is running"
            : student.score === null
              ? `Grade ${student.grade.toString()}, ${LEVELS[tournament.level].toLowerCase()} test`
              : `${student.score.toString()} points`}
        </Text>
      </View>
      {action}
    </View>
  );
};

const Students = ({ tournaments }: { tournaments: Tournament[] }) =>
  tournaments.flatMap((tournament) =>
    tournament.students.map((student) => (
      <Student
        key={tournament.id + student.id}
        tournament={tournament}
        student={student}
      />
    )),
  );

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
        <Loading failed={isError} onRetry={() => void refetch()} />
      </View>
    );
  }

  // The one to show is the next to close, or else the newest that has closed.
  const byTime = [...data.contests].sort(
    (a, b) => Date.parse(a.closes_at) - Date.parse(b.closes_at),
  );
  const shown =
    byTime.find((x) => Date.parse(x.closes_at) > now) ?? byTime.at(-1);
  // Each level has its own test on the same weekend.
  const current = byTime.filter((x) => x.opens_at === shown?.opens_at);
  const past = byTime
    .filter(
      (x) =>
        !!shown &&
        Date.parse(x.opens_at) < Date.parse(shown.opens_at) &&
        x.students.some(({ finished }) => finished),
    )
    .reverse();
  const hasStudents = current.some(({ students }) => students.length > 0);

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
      Weekend tournament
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
        <Text className="text-lg">No tournament is planned right now.</Text>
      </SplitPage>
    );
  }

  const isOver = Date.parse(shown.closes_at) <= now;
  const look = wide ? "ink" : "strong";
  return (
    <SplitPage
      onRefresh={() => void refetch()}
      panel={
        <View className="gap-3">
          {header}
          {title}
          <Text className="text-[17px] leading-6 text-ink">
            {isOver
              ? `${dates(shown.opens_at, shown.closes_at)}. This one has closed.`
              : `${dates(shown.opens_at, shown.closes_at)}, from ${dayAndHour(shown.opens_at)} to ${dayAndHour(shown.closes_at)}. Start any time. It takes ${shown.minutes.toString()} minutes.`}
          </Text>
        </View>
      }
      footer={
        !session ? (
          <Button
            look={look}
            onPress={() => {
              router.push("/profile");
            }}
          >
            Sign in
          </Button>
        ) : (
          !hasStudents && (
            <Button look={look} disabled>
              Sign-ups open soon
            </Button>
          )
        )
      }
    >
      <View className="gap-7">
        {hasStudents && (
          <View className="gap-3">
            <Heading>Your students</Heading>
            <Students tournaments={current} />
          </View>
        )}
        <View className="gap-4">
          <Step
            number={1}
            title="One timed test"
            text={`${shown.questions.toString()} questions, scored like a real contest`}
          />
          <Step
            number={2}
            title="See your rank"
            text={`By grade, ${dayAndHour(shown.results_at)}, by nickname`}
          />
          <Step
            number={3}
            title="Learn from it"
            text="Every miss shows the trick that solves it"
          />
        </View>
        {shown.members_only && !data.member && <Membership />}
        {past.map((tournament) => (
          <View key={tournament.id} className="gap-3">
            <Heading>
              {dates(tournament.opens_at, tournament.closes_at)}
            </Heading>
            <Students
              tournaments={[
                {
                  ...tournament,
                  students: tournament.students.filter((x) => x.finished),
                },
              ]}
            />
          </View>
        ))}
      </View>
    </SplitPage>
  );
}
