import { ReactNode } from "react";
import { FamilyWithTricks } from "~/api/families";
import { DONE_SCORE } from "~/api/scores";
import { prefetchTrick, TrickSummary } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { DoneMark } from "~/components/ui/DoneMark";
import { Text } from "~/components/ui/Text";
import { fromNotation, mathWidth } from "~/lib/math";
import { BestScores } from "~/lib/quiz/deviceScores";
import { useColors } from "~/lib/theme";
import { areNumbers, groupTopics, labelOf } from "~/lib/topicGroups";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, useWindowDimensions, View } from "react-native";

interface TopicProps {
  topic: TrickSummary;
  /** The best score so far. */
  score?: number;
}

interface TopicsProps {
  topics: TrickSummary[];
  best?: BestScores;
}

/** Opens a topic's page. Its name is always the whole one for screen readers. */
const TopicLink = ({
  topic,
  score,
  className,
  children,
}: TopicProps & { className: string; children: ReactNode }) => {
  const status =
    score === undefined
      ? ""
      : score >= DONE_SCORE
        ? ", done"
        : `, best score ${score.toFixed(0)}%`;
  const prefetch = () => {
    prefetchTrick(topic.name);
  };
  return (
    <Link href={trickPath(topic)} asChild>
      <Pressable
        aria-label={topic.title + status}
        onPressIn={prefetch}
        onHoverIn={prefetch}
        className={cn(
          "active:opacity-70 web:transition web:duration-150 web:hover:opacity-80",
          className,
        )}
      >
        {children}
      </Pressable>
    </Link>
  );
};

/** How wide an example is at the size 1. */
const widthOf = (example: string) => mathWidth(fromNotation(example), 700);

/** Buttons with only a number each, so that nothing has to be read. */
const NumberKeys = ({
  topics,
  best,
  large,
}: TopicsProps & { large?: boolean }) => (
  // The outer gap makes up for the half gap around each key.
  <View className="-m-1 flex-row flex-wrap">
    {topics.map((topic) => {
      const label = labelOf(topic);
      const share = (100 / (large ? 8 : 4)) * (label.length > 4 ? 2 : 1);
      return (
        <View
          key={topic.name}
          className="p-1"
          style={{ width: `${share.toString()}%` as `${number}%` }}
        >
          <TopicLink
            topic={topic}
            score={best?.[topic.id]}
            className="h-[50px] items-center justify-center rounded-[14px] border-[1.5px] border-line bg-card active:scale-[0.98]"
          >
            <Text className="text-[19px] leading-6 font-bold">{label}</Text>
            <View className="absolute right-1 top-1">
              <DoneMark score={best?.[topic.id]} size={16} />
            </View>
          </TopicLink>
        </View>
      );
    })}
  </View>
);

/** One topic below another, in one box. */
const Rows = ({
  topics,
  children,
}: {
  topics: TrickSummary[];
  children: (topic: TrickSummary) => ReactNode;
}) => (
  <View className="overflow-hidden rounded-[14px] border-[1.5px] border-line bg-card">
    {topics.map((topic, i) => (
      <View key={topic.name} className={i ? "border-t border-line" : ""}>
        {children(topic)}
      </View>
    ))}
  </View>
);

/** A trick's name, and a problem that it is for. */
const TrickRow = ({ topic, score }: TopicProps) => {
  // What is left beside the edges of the page, the drawer and the row.
  const room = Math.min(useWindowDimensions().width, 640) - 80;
  return (
    <TopicLink
      topic={topic}
      score={score}
      className="min-h-[46px] flex-row items-center gap-2 px-3 py-1.5"
    >
      <Text className="flex-1 leading-5 font-medium">{labelOf(topic)}</Text>
      <Maths
        size={Math.min(16, (room * 0.52) / widthOf(topic.example))}
        weight={700}
      >
        {topic.example}
      </Maths>
      <DoneMark score={score} size={20} />
    </TopicLink>
  );
};

/** The same on a laptop, where the problem comes first. */
const TrickTiles = ({ topics, best }: TopicsProps) => {
  const { width } = useWindowDimensions();
  const columns = width >= 1150 ? 4 : 3;
  // Beside the list of drawers and all edges.
  const room = (Math.min(width, 1280) - 458) / columns - 41;
  return (
    <View className="-m-1.5 flex-row flex-wrap">
      {topics.map((topic) => {
        const score = best?.[topic.id];
        const space = room - (score === undefined ? 0 : 28);
        return (
          <View
            key={topic.name}
            className="p-1.5"
            style={{ width: `${(100 / columns).toString()}%` as `${number}%` }}
          >
            <TopicLink
              topic={topic}
              score={score}
              className="min-h-[96px] grow justify-between gap-1.5 rounded-[14px] border-[1.5px] border-line bg-card px-3.5 py-3 active:scale-[0.98]"
            >
              <View className="flex-row items-start justify-between gap-1">
                <Maths
                  size={Math.min(20, space / widthOf(topic.example))}
                  weight={700}
                >
                  {topic.example}
                </Maths>
                <DoneMark score={score} size={24} />
              </View>
              <Text className="leading-5">{labelOf(topic)}</Text>
            </TopicLink>
          </View>
        );
      })}
    </View>
  );
};

/**
 * An example goes beside the title only where both fit on one line, and only if it adds something:
 * "Socks in the dark" can stand in the line below the title already.
 */
export const hasRoomForExample = (
  {
    title,
    inside,
    example,
  }: Pick<TrickSummary, "title" | "inside" | "example">,
  room: number,
) =>
  !inside?.toLowerCase().includes(example.toLowerCase()) &&
  16 * (0.56 * title.length + widthOf(example)) + 16 <= room;

/** A concept's name and what its page has. An example alone wouldn't say it. */
const ConceptRow = ({
  topic,
  score,
  large,
}: TopicProps & { large?: boolean }) => {
  const colors = useColors();
  const { width } = useWindowDimensions();
  // On a laptop: what is left beside the list of drawers, the edges, a mark and an arrow.
  const room = large ? Math.min(width, 1280) - 557 : 0;
  return (
    <TopicLink
      topic={topic}
      score={score}
      className={cn(
        "flex-row items-center gap-2 pr-2",
        large ? "min-h-[60px] py-2 pl-4" : "min-h-[52px] py-1.5 pl-3",
      )}
    >
      <View className="flex-1 gap-0.5">
        <Text className="leading-5 font-semibold">{labelOf(topic)}</Text>
        {!!topic.inside && (
          <Text className="text-sm leading-[18px] text-soft">
            {topic.inside}
          </Text>
        )}
      </View>
      {large && hasRoomForExample(topic, room) && (
        <Maths size={16} weight={700}>
          {topic.example}
        </Maths>
      )}
      <DoneMark score={score} size={large ? 24 : 20} />
      <ChevronRight size={18} strokeWidth={2.4} color={colors.soft} />
    </TopicLink>
  );
};

/** Leads to the same subject on the other tab. */
export interface Twin {
  label: string;
  count: number;
  onPress: () => void;
}

const INK = "#121014";

const TwinLink = ({ label, count, onPress }: Twin) => (
  <Pressable
    role="button"
    aria-label={`${label}, ${count.toString()} ${count === 1 ? "topic" : "topics"}`}
    onPress={onPress}
    className="min-h-[48px] flex-row items-center gap-2 rounded-[14px] bg-strong py-2 pl-3.5 pr-2.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150 web:hover:opacity-80"
  >
    <Text className="flex-1 leading-5 text-onstrong font-semibold">
      {label}
    </Text>
    <Text className="text-[15px] text-onstrong">{count}</Text>
    <ChevronRight size={20} strokeWidth={2.4} color={INK} />
  </Pressable>
);

/** What is in a drawer, under headings where it has many. */
export const Topics = ({
  family: { tab, tricks },
  best,
  large,
  twin,
}: {
  family: FamilyWithTricks;
  best?: BestScores;
  /** On a laptop. */
  large?: boolean;
  twin?: Twin;
}) => (
  <View className={large ? "gap-5" : "gap-3.5"}>
    {groupTopics(tricks).map(({ section, topics }) => (
      <View key={section} className="gap-2">
        {section && (
          <Text
            role="heading"
            aria-level={large ? 2 : 3}
            className={cn(
              "px-1 leading-5 text-soft font-semibold",
              !large && "text-[15px]",
            )}
          >
            {section}
          </Text>
        )}
        {areNumbers(topics) ? (
          <NumberKeys {...{ topics, best, large }} />
        ) : tab === "mental" && large ? (
          <TrickTiles {...{ topics, best }} />
        ) : (
          <Rows topics={topics}>
            {(topic) =>
              tab === "mental" ? (
                <TrickRow topic={topic} score={best?.[topic.id]} />
              ) : (
                <ConceptRow
                  topic={topic}
                  score={best?.[topic.id]}
                  large={large}
                />
              )
            }
          </Rows>
        )}
      </View>
    ))}
    {twin && <TwinLink {...twin} />}
  </View>
);
