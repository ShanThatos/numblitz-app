import { useState } from "react";
import {
  Ranking,
  useRanking,
  useTestReview,
  useTournaments,
} from "~/api/tournaments";
import { Misses, missesTitle } from "~/components/screens/tournament/Misses";
import { TournamentPage } from "~/components/screens/tournament/TournamentPage";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import {
  dates,
  dayAndHour,
  LEVELS,
  ordinal,
  withPlaces,
} from "~/lib/tournament";
import { cn } from "~/lib/utils";
import { useLocalSearchParams, useRouter } from "expo-router";
import { X } from "lucide-react-native";
import { Pressable, View } from "react-native";

const INK = "#121014";
/** After these, only the student's own place is shown. */
const SHOWN = 25;

const Places = ({ ranking, grade }: { ranking: Ranking; grade: number }) => {
  const [byGrade, setByGrade] = useState(true);
  const entries = withPlaces(
    ranking.entries.filter((entry) => !byGrade || entry.grade === grade),
  );
  const shown = entries.filter((entry, i) => i < SHOWN || entry.you);
  return (
    <View className="gap-3">
      <View role="tablist" className="flex-row gap-2">
        {[true, false].map((isGrade) => (
          <Pressable
            key={isGrade.toString()}
            role="tab"
            aria-selected={byGrade === isGrade}
            onPress={() => {
              setByGrade(isGrade);
            }}
            className={cn(
              "h-11 justify-center rounded-xl border px-4 active:opacity-70",
              byGrade === isGrade
                ? "border-strong bg-strong"
                : "border-line bg-card",
            )}
          >
            <Text
              className={cn(
                "font-semibold",
                byGrade === isGrade && "text-onstrong",
              )}
            >
              {isGrade ? `Grade ${grade.toString()}` : LEVELS[ranking.level]}
            </Text>
          </Pressable>
        ))}
      </View>
      <View className="overflow-hidden rounded-[18px] border border-line bg-card py-1.5">
        {shown.map((entry, i) => {
          const weight = entry.you ? "font-bold" : "font-normal";
          return (
            <View
              key={i}
              className={cn(
                "min-h-[50px] flex-row items-center gap-3 px-4",
                entry.you && "bg-pale",
              )}
            >
              <Text className="min-w-[28px] text-[17px] font-bold">
                {entry.place}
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
  const goBack = useGoBack(isPractice ? "/profile" : "/tournament");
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
                      ? dates(contest.opens_at, contest.closes_at)
                      : review.title}
                  </Text>
                )}
              </View>
              <View className="flex-row flex-wrap items-end gap-x-3.5 gap-y-1">
                <Text
                  role="heading"
                  aria-level={1}
                  className="text-[80px] leading-[84px] tracking-tighter text-ink font-bold"
                >
                  {review.score}
                </Text>
                <View className="pb-2">
                  {place !== undefined && grade !== undefined ? (
                    <>
                      <Text className="text-[17px] leading-[23px] text-ink font-medium">
                        {ordinal(place)} of {sameGrade.length}
                      </Text>
                      <Text className="text-[17px] leading-[23px] text-ink font-medium">
                        in grade {grade}
                      </Text>
                    </>
                  ) : (
                    <Text className="text-[17px] leading-[23px] text-ink font-medium">
                      points
                    </Text>
                  )}
                </View>
              </View>
              <Text className="leading-[23px] text-ink">
                {review.out &&
                  (review.reached
                    ? `Reached question ${review.reached.toString()}: ${review.right.toString()} right, ${missed.toString()} missed.\n`
                    : "No questions answered.\n")}
                {"5 points for each right, 4 off for each miss."}
              </Text>
            </View>
          }
          footer={
            !isPractice &&
            missed > 0 && (
              <Button
                look={wide ? "ink" : "strong"}
                onPress={() => {
                  router.push(`/tournament/misses?entry=${entry}`);
                }}
              >
                {missed === 1
                  ? "See my miss"
                  : `See my ${missed.toString()} misses`}
              </Button>
            )
          }
        >
          {!review.out ? (
            <View className="gap-1 rounded-[18px] bg-pale p-4">
              <Text className="text-[17px] font-semibold">
                The results come out {dayAndHour(review.results_at)}
              </Text>
              <Text className="leading-[22px]">
                Others may still take the same test. Come back then for your
                rank, the questions and the trick behind each miss.
              </Text>
            </View>
          ) : isPractice ? (
            // Nobody else took it, so there are no places to show.
            missed > 0 && (
              <View className="gap-3">
                <Text
                  role="heading"
                  aria-level={2}
                  className="text-xl font-bold"
                >
                  {missesTitle(review)}
                </Text>
                <Misses review={review} />
              </View>
            )
          ) : ranking && grade !== undefined ? (
            <Places ranking={ranking} grade={grade} />
          ) : (
            <Loading
              failed={rankingFailed}
              onRetry={() => void refetchRanking()}
            />
          )}
        </SplitPage>
      )}
    </TournamentPage>
  );
}
