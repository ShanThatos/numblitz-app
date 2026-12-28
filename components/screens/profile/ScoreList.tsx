import { useState } from "react";
import { DONE_SCORE, usePracticeQuizScores } from "~/api/scores";
import { useTricks } from "~/api/tricks";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { CardsPlaceholder } from "~/components/ui/Placeholders";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { DateTime } from "luxon";
import { Pressable, View } from "react-native";

const PAGE = 20;

/** The quizzes that were taken, the newest first. */
export function ScoreList({
  latest,
}: {
  /** Shows only so many, and a link to all of them. */
  latest?: number;
}) {
  const colors = useColors();
  const { data, isError, refetch } = usePracticeQuizScores();
  const { data: tricks } = useTricks();
  const [shown, setShown] = useState(PAGE);

  if (!data)
    return (
      <Loading failed={isError} onRetry={() => void refetch()}>
        <CardsPlaceholder count={5} />
      </Loading>
    );
  const scores = data.data;
  if (!scores.length) {
    return (
      <View className="rounded-[18px] bg-pale p-4">
        <Text className="leading-[22px]">
          Your quiz scores show up here. Pick a topic and take its quiz.
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-3">
      <View className="overflow-hidden rounded-[18px] border border-line bg-card">
        {scores
          .slice(0, latest ?? shown)
          .map(({ id, created_at: createdAt, model_id: trickId, score }, i) => {
            const value = Number(score);
            return (
              <Link
                key={id}
                href={`/profile/history/quiz/${id.toString()}`}
                asChild
              >
                <Pressable
                  className={cn(
                    "min-h-[62px] flex-row items-center gap-3 py-2 pl-2.5 pr-3 active:opacity-70",
                    i && "border-t border-line",
                  )}
                >
                  <View
                    className={cn(
                      "h-11 w-[60px] items-center justify-center rounded-xl",
                      value >= DONE_SCORE ? "bg-coral" : "bg-pale",
                    )}
                  >
                    <Text
                      className={cn(
                        "font-bold",
                        value >= DONE_SCORE && "text-ink",
                      )}
                    >
                      {value.toFixed(0)}%
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="leading-5 font-semibold">
                      {tricks
                        ? (tricks.find((trick) => trick.id === trickId)
                            ?.title ?? "Quiz")
                        : " "}
                    </Text>
                    <Text className="text-sm text-soft">
                      {DateTime.fromISO(createdAt).toLocaleString({
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                  <ChevronRight size={22} color={colors.soft} />
                </Pressable>
              </Link>
            );
          })}
        {latest && scores.length > latest && (
          <Link href="/profile/history" asChild>
            <Pressable className="min-h-[50px] flex-row items-center gap-3 border-t border-line pl-4 pr-3 active:opacity-70">
              <Text className="flex-1 font-semibold">
                See all {scores.length} quizzes
              </Text>
              <ChevronRight size={22} color={colors.soft} />
            </Pressable>
          </Link>
        )}
      </View>
      {!latest && scores.length > shown && (
        <Button
          look="outline"
          onPress={() => {
            setShown(shown + PAGE);
          }}
        >
          Show more
        </Button>
      )}
    </View>
  );
}
