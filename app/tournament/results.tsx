import { useState } from "react";
import {
  Ranking,
  useRanking,
  useTestReview,
  useTournaments,
} from "~/api/tournaments";
import { TournamentPage } from "~/components/screens/tournament/TournamentPage";
import { WholeTest } from "~/components/screens/tournament/WholeTest";
import { Button } from "~/components/ui/Button";
import {
  Confetti,
  easeInOut,
  Medal,
  part,
  spring,
  useElapsed,
} from "~/components/ui/celebrate";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { SplitPage } from "~/components/ui/SplitPage";
import { Tabs } from "~/components/ui/Tabs";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import {
  datesOf,
  dayAndHour,
  LEVELS,
  ordinal,
  pointsText,
  SUBJECTS,
  withPlaces,
} from "~/lib/tournament";
import { cn } from "~/lib/utils";
import { useLocalSearchParams, useRouter } from "expo-router";
import { X } from "lucide-react-native";
import { useWindowDimensions, View } from "react-native";

const INK = "#121014";
/** After these, only the student's own place is shown. */
const SHOWN = 25;

const ROW = 50;
const COUNTED = 1300;
const CLIMB = 1900;
const ARRIVED = COUNTED + CLIMB + 250;

const Places = ({
  ranking,
  grade,
  elapsed,
}: {
  ranking: Ranking;
  grade: number;
  elapsed: number;
}) => {
  const [byGrade, setByGrade] = useState(true);
  const entries = withPlaces(
    ranking.entries.filter((entry) => !byGrade || entry.grade === grade),
  );
  const shown = entries.filter((entry, i) => i < SHOWN || entry.you);
  const mine = shown.findIndex((entry) => entry.you);
  const from = Math.min(shown.length - 1, mine + 4);
  const slot =
    from - (from - mine) * easeInOut(part(elapsed, COUNTED + 150, CLIMB));
  const lift = Math.sin(part(elapsed, COUNTED, CLIMB + 300) * Math.PI);
  const slotOf = (i: number) =>
    i === mine
      ? slot
      : i < mine || i > from
        ? i
        : i - 1 + easeInOut(Math.min(1, Math.max(0, i - slot)));
  return (
    <View className="gap-3">
      <Tabs
        tabs={[
          { key: "grade", label: `Grade ${grade.toString()}` },
          { key: "level", label: LEVELS[ranking.level] },
        ]}
        active={byGrade ? "grade" : "level"}
        onPress={(key) => {
          setByGrade(key === "grade");
        }}
      />
      <View
        className="rounded-[18px] border border-line bg-card"
        style={{ height: shown.length * ROW + 2 }}
      >
        {shown.map((entry, i) => {
          const weight = entry.you ? "font-bold" : "font-normal";
          return (
            <View
              key={i}
              className={cn(
                "absolute left-0 right-0 flex-row items-center gap-3 px-4",
                entry.you && "bg-pale",
              )}
              style={{
                height: ROW,
                top: slotOf(i) * ROW,
                ...(entry.you && {
                  zIndex: 2,
                  borderRadius: 12 * lift,
                  transform: [{ scale: 1 + 0.035 * lift }],
                  boxShadow: `0 ${(6 * lift).toFixed(1)}px ${(18 * lift).toFixed(1)}px rgba(18,16,20,${(0.28 * lift).toFixed(2)})`,
                }),
              }}
            >
              <Text className="min-w-[28px] text-[17px] font-bold">
                {shown[Math.round(slotOf(i))].place}
              </Text>
              <Text className={cn("flex-1 text-[17px]", weight)}>
                {entry.name}
                {entry.you && " (you)"}
              </Text>
              <Text className="text-[17px] font-bold">{entry.score}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

export default function TournamentResultsScreen() {
  const { entry } = useLocalSearchParams<{ entry: string }>();
  const router = useRouter();
  const wide = useWideScreen();
  const { data: review, isError, refetch } = useTestReview(entry);
  const { data: tournaments } = useTournaments();
  const isOut = !!review?.out;
  const isPractice = review?.contest === null;
  const goBack = useGoBack(isPractice ? "/tests" : "/tournament");
  const {
    data: ranking,
    isError: rankingFailed,
    refetch: refetchRanking,
  } = useRanking(review?.contest, isOut);

  const contest = tournaments?.contests.find((x) => x.id === review?.contest);
  const you = ranking?.entries.find((x) => x.you);
  const grade = you?.grade;
  const sameGrade = withPlaces(
    ranking?.entries.filter((x) => x.grade === grade) ?? [],
  );
  const place = sameGrade.find((x) => x.you)?.place;
  const missed = review?.out ? review.missed : 0;
  const elapsed = useElapsed(9000, !!ranking);
  const popped = part(elapsed, ARRIVED, 700);
  const { width, height } = useWindowDimensions();

  return (
    <TournamentPage
      ready={!!review}
      failed={isError}
      onRetry={() => void refetch()}
    >
      {review && (
        <SplitPage
          panel={
            <View className="gap-3">
              <View className="-mx-2 flex-row items-center justify-between gap-3">
                <IconButton
                  icon={X}
                  label="Close"
                  color={INK}
                  onPress={goBack}
                />
                {(isPractice || contest) && (
                  <Text className="shrink pr-2.5 text-right text-ink font-semibold">
                    {contest
                      ? `${SUBJECTS[contest.subject]}, ${datesOf(contest)}`
                      : // The server writes "Number sense practice test".
                        review.title.replace(/\b[a-z]/g, (x) =>
                          x.toUpperCase(),
                        )}
                  </Text>
                )}
              </View>
              <View className="flex-row flex-wrap items-end gap-x-3.5 gap-y-1">
                <Text
                  role="heading"
                  aria-level={1}
                  className="text-[80px] leading-[84px] tracking-tighter text-ink font-bold"
                >
                  {place === undefined
                    ? review.score
                    : Math.round(
                        review.score *
                          easeInOut(part(elapsed, 200, COUNTED - 300)),
                      )}
                </Text>
                <View className="pb-2">
                  <Text className="text-[17px] leading-[23px] text-ink font-medium">
                    points
                  </Text>
                </View>
              </View>
              {place !== undefined && grade !== undefined && (
                <View
                  className="flex-row items-center gap-3 self-start rounded-2xl bg-deep px-4 py-2.5"
                  style={{
                    opacity: Math.min(1, popped * 5),
                    transform: [{ scale: 0.6 + 0.4 * spring(popped) }],
                    transformOrigin: "left center",
                  }}
                >
                  <Medal place={place} />
                  <Text className="text-[22px] leading-[28px] text-[#fff] font-bold">
                    {ordinal(place)} of {sameGrade.length} in grade {grade}
                  </Text>
                </View>
              )}
              <Text className="leading-[23px] text-ink">
                {review.out &&
                  (review.reached
                    ? `${review.right.toString()} right and ${missed.toString()} missed in the first ${review.reached.toString()}.\n`
                    : "No questions answered.\n")}
                {pointsText(review.points)}
              </Text>
            </View>
          }
          footer={
            !isPractice &&
            review.out && (
              <Button
                look={wide ? "deep" : "strong"}
                onPress={() => {
                  router.push(`/tournament/review?entry=${entry}`);
                }}
              >
                See the Whole Test
              </Button>
            )
          }
        >
          {!review.out ? (
            <View className="gap-1 rounded-[18px] bg-pale p-4">
              <Text className="text-[17px] font-semibold">
                Results come out {dayAndHour(review.results_at)}
              </Text>
              <Text className="leading-[22px]">
                Come back then to see your rank and the whole test with
                solutions.
              </Text>
            </View>
          ) : isPractice ? (
            // Nobody else took it, so there are no places to show.
            <WholeTest review={review} />
          ) : ranking && grade !== undefined ? (
            <Places ranking={ranking} grade={grade} elapsed={elapsed} />
          ) : (
            <Loading
              failed={rankingFailed}
              onRetry={() => void refetchRanking()}
            />
          )}
        </SplitPage>
      )}
      {place !== undefined && place <= 3 && (
        <Confetti
          elapsed={elapsed}
          bursts={[
            {
              x: -10,
              y: height * 0.62,
              angle: 66,
              spread: 40,
              power: 1750,
              count: 75,
              delay: ARRIVED + 150,
            },
            {
              x: width + 10,
              y: height * 0.62,
              angle: 114,
              spread: 40,
              power: 1750,
              count: 75,
              delay: ARRIVED + 150,
            },
          ]}
        />
      )}
    </TournamentPage>
  );
}
