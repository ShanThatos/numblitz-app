import { MemberProgress } from "~/api/progress";
import { Text } from "~/components/ui/Text";
import { DateTime } from "luxon";
import { View } from "react-native";

const HEIGHT = 110;
/** More bars than this don't fit on a phone. */
const SHOWN = 6;

const shortDate = (iso: string) => DateTime.fromISO(iso).toFormat("LLL d");

/** A bar for the score of each of the latest competitions. */
export function TestScores({ tests }: Pick<MemberProgress, "tests">) {
  const shown = tests.slice(-SHOWN);
  const best = Math.max(...tests.map(({ score }) => score));
  const highest = Math.max(1, ...shown.map(({ score }) => score));
  return (
    <View className="gap-2.5">
      <View className="flex-row items-baseline justify-between">
        <Text role="heading" aria-level={2} className="text-xl font-bold">
          Competitions
        </Text>
        <Text className="text-[15px] text-soft">best {best}</Text>
      </View>
      <View
        role="img"
        aria-label={`Scores: ${shown.map(({ opens_at: at, score }) => `${shortDate(at)}, ${score.toString()}`).join("; ")}`}
        className="rounded-[18px] border border-line bg-card px-3.5 pb-3 pt-4"
      >
        <View className="flex-row items-end gap-2 border-b-2 border-fg">
          {shown.map(({ entry, score }, i) => (
            <View key={entry} className="flex-1 items-center gap-1">
              <Text className="font-bold">{score}</Text>
              <View
                className={
                  i === shown.length - 1
                    ? "w-full max-w-[52px] rounded-t-[5px] bg-tick"
                    : "w-full max-w-[52px] rounded-t-[5px] bg-coral"
                }
                // Scores can be below zero.
                style={{ height: Math.max(3, (score / highest) * HEIGHT) }}
              />
            </View>
          ))}
        </View>
        <View className="flex-row gap-2 pt-1.5">
          {shown.map(({ entry, opens_at: at }) => (
            <Text
              key={entry}
              numberOfLines={1}
              className="flex-1 text-center text-[13px] text-soft"
            >
              {shortDate(at)}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}
