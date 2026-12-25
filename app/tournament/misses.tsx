import { MissedTrick, useMissedTricks, useTestReview } from "~/api/tournaments";
import { trickPath } from "~/api/tricks";
import { MathText } from "~/components/math/MathText";
import { ProblemText } from "~/components/math/ProblemText";
import { MarkNumber, written } from "~/components/screens/results/Review";
import { TournamentPage } from "~/components/screens/tournament/TournamentPage";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useStatusBar from "~/hooks/use-status-bar";
import { explainMistake } from "~/lib/quiz/feedback";
import { useColors } from "~/lib/theme";
import { Miss, missedTrickNames, missesOf } from "~/lib/tournament";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** What went wrong, and the trick in one line. */
const helpFor = (
  { mark, problem, answer, exact }: Miss,
  trick?: MissedTrick,
) => {
  if (exact !== undefined) {
    const [low, high] = [Math.ceil(exact * 0.95), Math.floor(exact * 1.05)];
    return [
      `Any whole number from ${low.toString()} to ${high.toString()} is right.`,
    ];
  }
  const slip = mark === "wrong" ? explainMistake(answer, problem.answer) : "";
  const { idea, sections } = trick?.lesson ?? { idea: "", sections: [] };
  // With more sections, there is no telling which one fits this problem.
  const formula = sections.length === 1 ? sections[0].formula?.[0] : undefined;
  return [slip, formula ?? idea].filter(Boolean);
};

const MissCard = ({ miss, trick }: { miss: Miss; trick?: MissedTrick }) => {
  const router = useRouter();
  const colors = useColors();
  const { number, mark, problem, answer, exact } = miss;
  return (
    <View className="gap-2.5 rounded-[18px] border border-line bg-card px-4 pb-2 pt-3.5">
      <View className="flex-row items-center gap-3">
        <MarkNumber number={number} mark={mark} />
        <View className="flex-1">
          <ProblemText size={(width) => (width > 9 ? 17 : 21)} weight={700}>
            {problem.question}
          </ProblemText>
        </View>
        <View className="max-w-[45%] shrink-0 flex-row items-center gap-1">
          {exact !== undefined && <Text className="text-soft">about</Text>}
          <ProblemText size={20} weight={700} align="right">
            {written(problem, problem.answer)}
          </ProblemText>
        </View>
      </View>
      {helpFor(miss, trick).map((line) => (
        <MathText key={line} size={16}>
          {line}
        </MathText>
      ))}
      <View className="min-h-11 flex-row flex-wrap items-center justify-between gap-x-3 border-t border-line pt-1">
        {mark === "skipped" ? (
          <Text className="text-[15px] text-soft">Skipped</Text>
        ) : (
          <View className="flex-row items-center gap-1.5">
            <Text className="text-[15px] text-soft">You typed</Text>
            <ProblemText size={16} color={colors.soft}>
              {written(problem, answer)}
            </ProblemText>
          </View>
        )}
        {trick && (
          <Pressable
            role="link"
            className="ml-auto h-11 shrink flex-row items-center gap-0.5 active:opacity-60"
            onPress={() => {
              router.push(trickPath(trick));
            }}
          >
            <Text
              numberOfLines={1}
              className="shrink text-[15px] font-semibold"
            >
              {trick.title}
            </Text>
            <ChevronRight size={18} strokeWidth={2.4} color={colors.fg} />
          </Pressable>
        )}
      </View>
    </View>
  );
};

export default function TournamentMissesScreen() {
  useStatusBar("page");
  const { entry } = useLocalSearchParams<{ entry: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const goBack = useGoBack(`/tournament/results?entry=${entry}`);
  const { data: review, isError, refetch } = useTestReview(entry);
  const misses = review ? missesOf(review) : [];
  const names = missedTrickNames(misses);
  const { data: tricks } = useMissedTricks(names);

  return (
    <TournamentPage
      ready={!!review}
      failed={isError}
      onRetry={() => void refetch()}
    >
      <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
        <ScrollView className="flex-1">
          <View className="mx-auto w-full max-w-[640px] gap-3 px-4 pb-6 pt-2">
            <View className="-ml-2 flex-row items-center gap-1 pb-1">
              <IconButton icon={ChevronLeft} label="Back" onPress={goBack} />
              <Text
                role="heading"
                aria-level={1}
                className="text-[25px] leading-8 tracking-tight font-bold"
              >
                {misses.length === 1
                  ? "Your miss"
                  : `Your ${misses.length.toString()} misses`}
              </Text>
            </View>
            {misses.map((miss) => (
              <MissCard
                key={miss.number}
                miss={miss}
                trick={tricks?.find(({ name }) => name === miss.trick)}
              />
            ))}
          </View>
        </ScrollView>
        {names.length > 0 && (
          <View
            className="bg-pale"
            style={{ paddingBottom: Math.max(insets.bottom, 12) }}
          >
            <View className="mx-auto w-full max-w-[640px] gap-3 px-4 pt-4">
              <View className="gap-1">
                <Text className="text-[17px] font-semibold">
                  Practice just these kinds
                </Text>
                <Text className="text-[15px] leading-[21px] text-soft">
                  20 new problems from the tricks you missed. Part of
                  membership.
                </Text>
              </View>
              <Button
                onPress={() => {
                  router.push(`/tournament/practice?entry=${entry}`);
                }}
              >
                Start practice
              </Button>
            </View>
          </View>
        )}
      </View>
    </TournamentPage>
  );
}
