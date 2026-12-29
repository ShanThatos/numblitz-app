import { useTestReview } from "~/api/tournaments";
import { TournamentPage } from "~/components/screens/tournament/TournamentPage";
import { WholeTest } from "~/components/screens/tournament/WholeTest";
import { IconButton } from "~/components/ui/IconButton";
import { PageScroll } from "~/components/ui/PageScroll";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useStatusBar from "~/hooks/use-status-bar";
import { Redirect, useLocalSearchParams } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** A competition test, once the results are out. The results page itself has the ranks. */
export default function TournamentReviewScreen() {
  useStatusBar("page");
  const { entry } = useLocalSearchParams<{ entry: string }>();
  const insets = useSafeAreaInsets();
  const goBack = useGoBack(`/tournament/results?entry=${entry}`);
  const { data: review, isError, refetch } = useTestReview(entry);

  if (review?.out === false)
    return <Redirect href={`/tournament/results?entry=${entry}`} />;
  return (
    <TournamentPage
      ready={!!review}
      failed={isError}
      onRetry={() => void refetch()}
    >
      <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
        <PageScroll className="flex-1">
          <View className="mx-auto w-full max-w-[640px] gap-5 px-4 pb-10 pt-2">
            <View className="-ml-2 flex-row items-center gap-1">
              <IconButton icon={ChevronLeft} label="Back" onPress={goBack} />
              <Text
                role="heading"
                aria-level={1}
                className="text-[25px] leading-8 tracking-tight font-bold"
              >
                Your Test
              </Text>
            </View>
            {review && <WholeTest review={review} />}
          </View>
        </PageScroll>
      </View>
    </TournamentPage>
  );
}
