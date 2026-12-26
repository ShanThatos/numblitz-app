// SVG shapes have an x and a y. Only the ones that every React Native view has are deprecated.
/* eslint-disable @typescript-eslint/no-deprecated */
import { useState } from "react";
import { fontFamily, Text } from "~/components/ui/Text";
import { TestScore, ticksFor } from "~/lib/scoreChart";
import { useColors } from "~/lib/theme";
import { DateTime } from "luxon";
import { Pressable, View } from "react-native";
import Svg, {
  Circle,
  Line,
  Polyline,
  Rect,
  Text as SvgText,
} from "react-native-svg";

const HEIGHT = 168;
const TOP = 14;
const BOTTOM = 28;
/** Room for the numbers at the side. */
const LEFT = 36;
const RIGHT = 14;

const shortDate = (iso: string) => DateTime.fromISO(iso).toFormat("LLL d");

/** A turned square, so that competitions differ in more than color. */
const Diamond = ({ x, y, size }: { x: number; y: number; size: number }) => {
  const { fg, card } = useColors();
  return (
    <Rect
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      rx={1.5}
      fill={fg}
      stroke={card}
      strokeWidth={2}
      transform={`rotate(45 ${x.toString()} ${y.toString()})`}
    />
  );
};

const Key = ({ isCompetition }: { isCompetition: boolean }) => {
  const { tick } = useColors();
  return (
    <View className="flex-row items-center gap-1.5">
      <Svg width={16} height={16}>
        {isCompetition ? (
          <Diamond x={8} y={8} size={10} />
        ) : (
          <Circle cx={8} cy={8} r={5} fill={tick} />
        )}
      </Svg>
      <Text className="text-[15px] text-soft">
        {isCompetition ? "Competition" : "Practice test"}
      </Text>
    </View>
  );
};

/** The scores of one subject, in the order the tests were taken. A tap on one says more. */
export function ScoreChart({
  title,
  scores,
}: {
  title: string;
  /** Oldest first. */
  scores: TestScore[];
}) {
  const { soft, pale, tick, card } = useColors();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number>();

  const values = scores.map(({ score }) => score);
  const ticks = ticksFor(values);
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const step = (width - LEFT - RIGHT) / Math.max(1, scores.length - 1);
  const xOf = (i: number) =>
    scores.length === 1 ? (LEFT + width - RIGHT) / 2 : LEFT + i * step;
  // With many tests the line says it all, and dots would only cover each other.
  const isCrowded = step < 12;
  const dot = isCrowded ? 4 : 5.5;
  const yOf = (score: number) =>
    TOP + ((high - score) / (high - low)) * (HEIGHT - TOP - BOTTOM);

  const last = scores.length - 1;
  const shown = Math.min(picked ?? last, last);
  const { at, score, isCompetition } = scores[shown];
  const about = `${shortDate(at)}, ${isCompetition ? "competition" : "practice test"}`;
  const kinds = [false, true].filter((kind) =>
    scores.some((x) => x.isCompetition === kind),
  );

  return (
    <View className="gap-1.5 rounded-[18px] border border-line bg-card px-4 pb-3 pt-3.5">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text role="heading" aria-level={3} className="text-[17px] font-bold">
          {title}
        </Text>
        <Text className="text-[15px] text-soft">
          best {Math.max(...values)}
        </Text>
      </View>
      <View className="flex-row items-baseline gap-2">
        <Text className="text-[28px] leading-9 tracking-tight font-bold">
          {score}
        </Text>
        <Text className="flex-1 text-[15px] text-soft">{about}</Text>
      </View>
      <View
        style={{ height: HEIGHT }}
        onLayout={(event) => {
          setWidth(event.nativeEvent.layout.width);
        }}
      >
        {width > 0 && (
          <Svg width={width} height={HEIGHT} aria-hidden>
            {ticks.map((value) => (
              <Line
                key={value}
                x1={LEFT}
                x2={width}
                y1={yOf(value)}
                y2={yOf(value)}
                stroke={pale}
                strokeWidth={1}
              />
            ))}
            {ticks.map((value) => (
              <SvgText
                key={value}
                x={LEFT - 10}
                y={yOf(value) + 4}
                fontSize={12}
                fontFamily={fontFamily(400)}
                fill={soft}
                textAnchor="end"
              >
                {value}
              </SvgText>
            ))}
            <Line
              x1={xOf(shown)}
              x2={xOf(shown)}
              y1={TOP}
              y2={HEIGHT - BOTTOM}
              stroke={soft}
              strokeWidth={1}
            />
            <Polyline
              points={scores
                .map(
                  ({ score }, i) =>
                    `${xOf(i).toString()},${yOf(score).toString()}`,
                )
                .join(" ")}
              fill="none"
              stroke={tick}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            {scores.map(({ at, score, isCompetition }, i) =>
              isCompetition ? (
                <Diamond
                  key={at}
                  x={xOf(i)}
                  y={yOf(score)}
                  size={2 * dot + 1}
                />
              ) : isCrowded && i !== shown ? null : (
                <Circle
                  key={at}
                  cx={xOf(i)}
                  cy={yOf(score)}
                  r={i === shown ? dot + 1.5 : dot}
                  fill={tick}
                  stroke={card}
                  strokeWidth={2}
                />
              ),
            )}
            {[0, last].map(
              (i) =>
                (i === 0 || last > 0) && (
                  <SvgText
                    key={i}
                    x={last === 0 ? xOf(0) : i === 0 ? LEFT : width}
                    y={HEIGHT - 6}
                    fontSize={12}
                    fontFamily={fontFamily(400)}
                    fill={soft}
                    textAnchor={
                      last === 0 ? "middle" : i === 0 ? "start" : "end"
                    }
                  >
                    {shortDate(scores[i].at)}
                  </SvgText>
                ),
            )}
          </Svg>
        )}
        {width > 0 &&
          scores.map(({ at, score }, i) => (
            <Pressable
              key={at}
              role="button"
              aria-label={`${shortDate(at)}, ${score.toString()} points`}
              className="absolute bottom-0 top-0"
              style={{
                left: xOf(i) - Math.min(step, 60) / 2,
                width: Math.min(step, 60),
              }}
              onHoverIn={() => {
                setPicked(i);
              }}
              onPress={() => {
                setPicked(i);
              }}
            />
          ))}
      </View>
      {kinds.length > 1 && (
        <View className="flex-row flex-wrap gap-x-5 gap-y-1">
          {kinds.map((kind) => (
            <Key key={kind.toString()} isCompetition={kind} />
          ))}
        </View>
      )}
    </View>
  );
}
