import { useState } from "react";
import {
  messageFor,
  redeemAccessCode,
  Tournament,
  useTournaments,
} from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import useGoBack from "~/hooks/use-go-back";
import useNow from "~/hooks/use-now";
import useWideScreen from "~/hooks/use-wide-screen";
import { dates, day, dayAndHour, LEVELS } from "~/lib/tournament";
import { cn } from "~/lib/utils";
import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { Pressable, View } from "react-native";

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

/** For families who got a code from us, and so don't pay. */
const AccessCode = ({ onRedeemed }: { onRedeemed: () => Promise<unknown> }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [code, setCode] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  const send = async () => {
    setIsSending(true);
    setProblem("");
    try {
      await redeemAccessCode(code);
      await onRedeemed();
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  if (!isOpen) {
    return (
      <Button
        look="outline"
        onPress={() => {
          setIsOpen(true);
        }}
      >
        I have an access code
      </Button>
    );
  }
  return (
    <View className="gap-3">
      <TextField
        label="Access code"
        autoFocus
        onChangeText={(text) => {
          setCode(text);
          setProblem("");
        }}
        onSubmitEditing={() => void send()}
        maxLength={12}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
      />
      <Problem>{problem}</Problem>
      <Button loading={isSending} onPress={() => void send()}>
        Use this code
      </Button>
    </View>
  );
};

const Membership = () => (
  <View className="gap-3">
    <Heading>For parents</Heading>
    <View className="flex-row items-center gap-3 rounded-[18px] border-2 border-fg bg-pale px-4 py-3.5">
      <View className="flex-1">
        <Text className="text-[17px] font-semibold">Membership</Text>
        <Text className="text-[15px] leading-[21px] text-soft">
          Every competition, plus practice on what they miss
        </Text>
      </View>
      <Text className="text-2xl font-bold">
        $10 <Text className="text-[15px] font-medium">a month</Text>
      </Text>
    </View>
  </View>
);

/** One tournament of the student's, with what to do next. */
const Test = ({
  tournament,
  title,
  member,
}: {
  tournament: Tournament;
  title: string;
  member: boolean;
}) => {
  const router = useRouter();
  const now = useNow();
  const { id, level, entry } = tournament;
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
    <View className="min-h-[72px] flex-row items-center gap-3 rounded-[18px] border border-line bg-card px-4 py-2.5">
      <View className="flex-1">
        <Text className="text-[19px] font-semibold">{title}</Text>
        <Text className="text-[15px] text-soft">
          {isStarted
            ? "The clock is running"
            : entry?.finished
              ? `${(entry.score ?? 0).toString()} points`
              : `${LEVELS[level]} test`}
        </Text>
      </View>
      {action}
    </View>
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
  const current = byTime.filter((x) => x.opens_at === shown?.opens_at);
  const past = byTime
    .filter(
      (x) =>
        !!shown &&
        Date.parse(x.opens_at) < Date.parse(shown.opens_at) &&
        x.entry?.finished,
    )
    .reverse();
  // Each level has its own test, and a student takes one.
  const own = current.find(({ suits, entry }) => suits || entry);
  const { student } = data;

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
      Virtual number sense competition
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
              : `${dates(shown.opens_at, shown.closes_at)}, from ${dayAndHour(shown.opens_at)} to ${dayAndHour(shown.closes_at)}. Take it at home on a phone, tablet or computer, any time in those hours. It takes ${shown.minutes.toString()} minutes.`}
          </Text>
        </View>
      }
      footer={
        !student && data.open ? (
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
          (own ? (
            <Test
              tournament={own}
              title={`Hi, ${student.name.split(" ")[0]}!`}
              member={data.member}
            />
          ) : (
            <Text className="text-lg">
              There is no test for grade {student.grade} this time.
            </Text>
          ))}
        <View className="gap-4">
          <Step
            number={1}
            title="One timed test"
            text={`${shown.questions.toString()} questions, scored like a real contest`}
          />
          <Step
            number={2}
            title="See your rank"
            text={`By grade, ${dayAndHour(shown.results_at)}`}
          />
          <Step
            number={3}
            title="Learn from it"
            text="Every miss shows the trick that solves it"
          />
        </View>
        {data.free_until ? (
          <Text className="text-soft">
            Your free membership lasts until {day(data.free_until)}.
          </Text>
        ) : (
          shown.members_only &&
          !data.member && (
            <View className="gap-3">
              <Membership />
              {student && <AccessCode onRedeemed={refetch} />}
            </View>
          )
        )}
        {past.length > 0 && (
          <View className="gap-3">
            <Heading>Before</Heading>
            {past.map((tournament) => (
              <Test
                key={tournament.id}
                tournament={tournament}
                title={dates(tournament.opens_at, tournament.closes_at)}
                member={data.member}
              />
            ))}
          </View>
        )}
      </View>
    </SplitPage>
  );
}
