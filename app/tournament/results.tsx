import { useRanking, useTestReview, useTournaments } from "~/api/tournaments";
import {
  ARRIVED,
  PlaceBadge,
  Places,
} from "~/components/screens/tournament/Places";
import { TournamentPage } from "~/components/screens/tournament/TournamentPage";
import { WholeTest } from "~/components/screens/tournament/WholeTest";
import { Button } from "~/components/ui/Button";
import { Confetti, CountUp } from "~/components/ui/celebrate";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useFirstLook from "~/hooks/use-first-look";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import useWindowSize from "~/hooks/use-window-size";
import { useBusy } from "~/lib/busy";
import { fromBothSides } from "~/lib/celebration";
import {
  datesOf,
  dayAndHour,
  pointsText,
  SUBJECTS,
  withPlaces,
} from "~/lib/tournament";
import { useLocalSearchParams, useRouter } from "expo-router";
import { X } from "lucide-react-native";
import { View } from "react-native";

const COUNT = { from: 200, length: 1000 };

export default function TournamentResultsScreen() {
  useBusy();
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
  const isFirstLook = useFirstLook(entry, !!ranking);
  // The score and the place are one movement, so they start together.
  const isReady =
    !!review &&
    (!isOut ||
      isPractice ||
      rankingFailed ||
      (!!ranking && isFirstLook !== undefined));
  const plays = !!isFirstLook && place !== undefined;
  const { width, height } = useWindowSize();

  return (
    <TournamentPage
      ready={isReady}
      failed={isError}
      onRetry={() => void refetch()}
    >
      {review && (
        <View className="flex-1">
          <SplitPage
            panel={
              <View className="gap-3">
                <View className="-mx-2 flex-row items-center justify-between gap-3">
                  <IconButton
                    icon={X}
                    label="Close"
                    iconClassName="text-ink"
                    onPress={goBack}
                  />
                  {(isPractice || contest) && (
                    <Text className="shrink pr-2.5 text-right font-semibold text-ink">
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
                  <CountUp to={review.score} plays={plays} {...COUNT} />
                  <View className="pb-2">
                    <Text className="font-medium text-[17px] leading-[23px] text-ink">
                      points
                    </Text>
                  </View>
                </View>
                {place !== undefined && grade !== undefined && (
                  <PlaceBadge
                    place={place}
                    of={sameGrade.length}
                    grade={grade}
                    plays={plays}
                  />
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
                <Text className="font-semibold text-[17px]">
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
              <Places ranking={ranking} grade={grade} plays={plays} />
            ) : (
              <Loading
                failed={rankingFailed}
                onRetry={() => void refetchRanking()}
              />
            )}
          </SplitPage>
          {plays && place <= 3 && (
            <Confetti
              bursts={fromBothSides(width, height * 0.62, {
                power: 1750,
                count: 75,
                delay: ARRIVED + 150,
              })}
            />
          )}
        </View>
      )}
    </TournamentPage>
  );
}
