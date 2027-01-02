import useElapsed from "~/hooks/use-elapsed";
import useWindowSize from "~/hooks/use-window-size";
import {
  Burst,
  confettiLength,
  confettiPaths,
  easeInOut,
  easeOut,
  progress,
  spring,
} from "~/lib/celebration";
import { useColors } from "~/lib/theme";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { Text } from "./Text";

interface Timed {
  plays: boolean;
  from: number;
  length: number;
}

/** A large score that counts up. A good one jumps when it gets there. */
export function CountUp({
  to,
  unit = "",
  plays,
  from,
  length,
  jump = 0,
}: Timed & { to: number; unit?: string; jump?: number }) {
  const elapsed = useElapsed(from + length + 420, plays);
  const shown = to * easeInOut(progress(elapsed, from, length));
  const jumped = Math.sin(progress(elapsed, from + length, 420) * Math.PI);
  return (
    <Text
      role="heading"
      aria-level={1}
      aria-label={`${Math.round(to).toString()}${unit}`}
      className="origin-bottom-left font-bold text-[80px] leading-[84px] tracking-tighter text-ink"
      style={{ transform: [{ scale: 1 + jump * jumped }] }}
    >
      {Math.round(shown).toString()}
      {unit}
    </Text>
  );
}

export function Confetti({ bursts }: { bursts: Burst[] }) {
  const colors = useColors();
  const { width, height } = useWindowSize();
  const length = confettiLength(bursts);
  const elapsed = useElapsed(length);
  const inks = [
    "#FFFFFF",
    colors.deep,
    colors.tick,
    "#F7CDC3",
    "#FDE9A9",
    colors.coral,
  ];
  if (elapsed >= length) return null;
  return (
    <View aria-hidden className="pointer-events-none absolute top-0 left-0">
      <Svg width={width} height={height}>
        {confettiPaths(bursts, inks.length, elapsed).map((path, i) => (
          <Path key={i} d={path} fill={inks[i]} />
        ))}
      </Svg>
    </View>
  );
}

const CHECK = 17;
const CHECK_MS = 720;

/** The check mark of a finished topic, which draws itself. */
export function DrawnCheck({
  size,
  from,
  plays,
}: Omit<Timed, "length"> & { size: number }) {
  const colors = useColors();
  const elapsed = useElapsed(from + CHECK_MS, plays) - from;
  const ring = progress(elapsed, 60, 650);
  const drawn = easeOut(progress(elapsed, 200, 380));
  return (
    <View style={{ width: size, height: size }}>
      {ring > 0 && ring < 1 && (
        <View
          className="absolute size-full rounded-full border-4 border-[#fff]"
          style={{
            opacity: 1 - ring,
            transform: [{ scale: 1 + easeOut(ring) * 1.5 }],
          }}
        />
      )}
      <View
        style={{ transform: [{ scale: spring(progress(elapsed, 0, 700)) }] }}
      >
        <Svg aria-hidden width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={12} fill="#fff" />
          <Circle cx={12} cy={12} r={10.3} fill={colors.tick} />
          {drawn > 0 && (
            <Path
              d="M7.4 12.5l3.2 3.2 6.2-6.8"
              fill="none"
              stroke="#fff"
              strokeWidth={2.7}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={[CHECK, CHECK]}
              strokeDashoffset={CHECK * (1 - drawn)}
            />
          )}
        </Svg>
      </View>
    </View>
  );
}

const MEDALS = [
  { color: "#F2C14E", digit: "M15 23l2.6-2v10" },
  { color: "#C9CDD3", digit: "M14 23.4c.4-3 6-3 6 .2 0 2.4-4 4-6 7.2h6.4" },
  {
    color: "#D39A6A",
    digit:
      "M14 22.4c1-2.4 6-2 5.7 1 0 2-2 2.3-3 2.3 1.5 0 3.6.5 3.6 2.8 0 3.3-5.5 3.6-6.5 1",
  },
];

export function Medal({ place }: { place: number }) {
  if (place > MEDALS.length) return null;
  const { color, digit } = MEDALS[place - 1];
  return (
    <Svg aria-hidden width={34} height={40} viewBox="0 0 34 40">
      <Path d="M9 2h7l4 14h-8zM25 2h-7l-4 14h8z" fill="#F7CDC3" />
      <Circle cx={17} cy={26} r={12.5} fill={color} />
      <Circle
        cx={17}
        cy={26}
        r={9.6}
        fill="none"
        stroke="#121014"
        strokeOpacity={0.25}
        strokeWidth={1.3}
      />
      <Path
        d={digit}
        fill="none"
        stroke="#121014"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
