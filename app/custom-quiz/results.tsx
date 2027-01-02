import { useCustomQuizReview } from "~/api/customQuizzes";
import { useTricks } from "~/api/tricks";
import { TournamentPage } from "~/components/screens/tournament/TournamentPage";
import { WholeTest } from "~/components/screens/tournament/WholeTest";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { LinkRows } from "~/components/ui/LinkRows";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import { useBusy } from "~/lib/busy";
import { byTopic } from "~/lib/customQuiz";
import { trickPath } from "~/lib/trickPage";
import { useLocalSearchParams, useRouter } from "expo-router";
import { X } from "lucide-react-native";
import { View } from "react-native";

const INK = "#121014";

/** The score of a custom quiz, how each topic went, and every question with its solution. */
export default function CustomQuizResultsScreen() {
  useBusy();
  const { entry } = useLocalSearchParams<{ entry: string }>();
  const router = useRouter();
  const wide = useWideScreen();
  const { data: review, isError, refetch } = useCustomQuizReview(entry);
  const { data: tricks } = useTricks();
  const goBack = useGoBack(
    review ? `/custom-quiz?id=${review.quiz}` : "/tests",
  );
  const topics = review
    ? byTopic(review.topics, review.tricks, review.marks).flatMap((topic) => {
        const trick = tricks?.find(({ name }) => name === topic.name);
        return trick ? [{ ...topic, trick }] : [];
      })
    : [];
  const all = review?.marks.length ?? 0;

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
                <Text className="shrink pr-2.5 text-right text-ink font-semibold">
                  Custom Quiz
                </Text>
              </View>
              <View className="flex-row flex-wrap items-end gap-x-3.5 gap-y-1">
                <Text
                  role="heading"
                  aria-level={1}
                  className="text-[80px] leading-[84px] tracking-tighter text-ink font-bold"
                >
                  {Math.round((review.right * 100) / all)}%
                </Text>
                <View className="pb-2">
                  <Text className="text-[17px] leading-[23px] text-ink font-medium">
                    {review.right} right
                  </Text>
                  <Text className="text-[17px] leading-[23px] text-ink font-medium">
                    {review.missed
                      ? `${review.missed.toString()} missed`
                      : "Every one!"}
                  </Text>
                </View>
              </View>
            </View>
          }
          footer={
            <Button
              look={wide ? "deep" : "strong"}
              onPress={() => {
                router.replace(`/custom-quiz/take?id=${review.quiz}`);
              }}
            >
              Try New Problems
            </Button>
          }
        >
          <View className="gap-7">
            {topics.length > 1 && (
              <View className="gap-2.5">
                <Text
                  role="heading"
                  aria-level={2}
                  className="text-xl font-bold"
                >
                  By Topic
                </Text>
                <LinkRows
                  rows={topics.map(({ name, right, count, trick }) => ({
                    key: name,
                    title: trick.title,
                    value: `${right.toString()} of ${count.toString()}`,
                    href: trickPath(trick),
                  }))}
                />
              </View>
            )}
            <WholeTest review={review} title="The Whole Quiz" />
          </View>
        </SplitPage>
      )}
    </TournamentPage>
  );
}
