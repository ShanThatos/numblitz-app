import { Text } from "~/components/ui/Text";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { DateTime } from "luxon";
import { Pressable, View } from "react-native";

const HEIGHT = 110;
/** More bars than this don't fit on a phone. */
const SHOWN = 6;

const shortDate = (iso: string) => DateTime.fromISO(iso).toFormat("LLL d");

interface TestScoresProps {
  title: string;
  /** Oldest first. */
  tests: { entry: string; at: string; score: number }[];
  /** A few words beside the title. */
  note?: string;
}

/** A bar for the score of each of the latest tests, which opens its results. */
export function TestScores({ title, tests, note }: TestScoresProps) {
  const shown = tests.slice(-SHOWN);
  const highest = Math.max(1, ...shown.map(({ score }) => score));
  return (
    <View className="gap-2.5">
      <View className="flex-row items-baseline justify-between">
        <Text role="heading" aria-level={2} className="text-xl font-bold">
          {title}
        </Text>
        {!!note && <Text className="text-[15px] text-soft">{note}</Text>}
      </View>
      <View className="flex-row items-end gap-2 rounded-[18px] border border-line bg-card px-3.5 pb-3 pt-4">
        {shown.map(({ entry, at, score }, i) => (
          <Link key={entry} href={`/tournament/results?entry=${entry}`} asChild>
            <Pressable
              aria-label={`${shortDate(at)}, ${score.toString()} points`}
              className="flex-1 items-center active:opacity-70"
            >
              <Text className="pb-1 font-bold">{score}</Text>
              <View
                className={cn(
                  "w-full max-w-[52px] rounded-t-[5px]",
                  i === shown.length - 1 ? "bg-tick" : "bg-coral",
                )}
                // Scores can be below zero.
                style={{ height: Math.max(3, (score / highest) * HEIGHT) }}
              />
              {/* Wider than its column, so that the line has no gaps. */}
              <View className="-mx-1 h-0.5 self-stretch bg-fg" />
              <Text
                numberOfLines={1}
                className="pt-1.5 text-center text-[13px] text-soft"
              >
                {shortDate(at)}
              </Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </View>
  );
}
