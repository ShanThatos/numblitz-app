import { useState } from "react";
import { Ranking } from "~/api/tournaments";
import { Medal } from "~/components/ui/celebrate";
import { Tabs } from "~/components/ui/Tabs";
import { Text } from "~/components/ui/Text";
import useElapsed from "~/hooks/use-elapsed";
import { easeInOut, progress, spring } from "~/lib/celebration";
import { LEVELS, ordinal, withPlaces } from "~/lib/tournament";
import { cn } from "~/lib/utils";
import { View } from "react-native";

/** After these, only the student's own place is shown. */
const SHOWN = 25;
const ROW = 50;

const CLIMB_FROM = 1450;
const CLIMB_MS = 1900;
const MOST_STEPS = 4;
/** When the place is known. */
export const ARRIVED = CLIMB_FROM + CLIMB_MS + 100;
const POP_MS = 700;

export function PlaceBadge({
  place,
  of,
  grade,
  plays,
}: {
  place: number;
  of: number;
  grade: number;
  plays: boolean;
}) {
  const popped = progress(useElapsed(ARRIVED + POP_MS, plays), ARRIVED, POP_MS);
  return (
    <View
      className="origin-left flex-row items-center gap-3 self-start rounded-2xl bg-deep px-4 py-2.5"
      style={{
        opacity: Math.min(1, popped * 5),
        transform: [{ scale: 0.6 + 0.4 * spring(popped) }],
      }}
    >
      <Medal place={place} />
      <Text className="shrink font-bold text-[22px] leading-[28px] text-[#fff]">
        {ordinal(place)} of {of} in grade {grade}
      </Text>
    </View>
  );
}

export function Places({
  ranking,
  grade,
  plays,
}: {
  ranking: Ranking;
  grade: number;
  plays: boolean;
}) {
  const [byGrade, setByGrade] = useState(true);
  const elapsed = useElapsed(ARRIVED, plays);
  const entries = withPlaces(
    ranking.entries.filter((entry) => !byGrade || entry.grade === grade),
  );
  const shown = entries.filter((entry, i) => i < SHOWN || entry.you);
  const mine = shown.findIndex((entry) => entry.you);
  const start = Math.min(shown.length - 1, mine + MOST_STEPS);
  const climbed = easeInOut(progress(elapsed, CLIMB_FROM, CLIMB_MS));
  const slot = start - (start - mine) * climbed;
  const lift =
    start > mine
      ? Math.sin(progress(elapsed, CLIMB_FROM - 100, CLIMB_MS + 200) * Math.PI)
      : 0;
  const slotOf = (i: number) => {
    if (i === mine) return slot;
    if (i < mine || i > start) return i;
    return i - 1 + easeInOut(Math.min(1, Math.max(0, i - slot)));
  };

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
      <View className="rounded-[18px] border border-line bg-card">
        {shown.map((entry, i) => (
          <View
            key={i}
            className={cn(
              "flex-row items-center gap-3 px-4",
              entry.you && "bg-pale",
              i === 0 && "rounded-t-[17px]",
              i === shown.length - 1 && "rounded-b-[17px]",
            )}
            style={{
              height: ROW,
              transform: [
                { translateY: (slotOf(i) - i) * ROW },
                { scale: entry.you ? 1 + 0.035 * lift : 1 },
              ],
              ...(entry.you &&
                lift > 0 && {
                  zIndex: 1,
                  borderRadius: 12,
                  boxShadow: `0px 6px 18px rgba(18, 16, 20, ${(0.28 * lift).toFixed(2)})`,
                }),
            }}
          >
            <Text className="min-w-[28px] font-bold text-[17px]">
              {shown[Math.round(slotOf(i))].place}
            </Text>
            <Text
              className={cn(
                "flex-1 text-[17px]",
                entry.you ? "font-bold" : "font-normal",
              )}
            >
              {entry.name}
              {entry.you && " (you)"}
            </Text>
            <Text className="font-bold text-[17px]">{entry.score}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
