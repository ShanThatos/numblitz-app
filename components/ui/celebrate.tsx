import { ReactNode, useEffect, useState } from "react";
import { useColors } from "~/lib/theme";
import { useWindowDimensions, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useReducedMotion } from "./animated";

export const useElapsed = (length: number, when = true) => {
  const isStill = useReducedMotion();
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (isStill || !when) return;
    let frame = 0;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      setElapsed(now - start);
      if (now - start < length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [isStill, length, when]);
  return isStill ? length : elapsed;
};

export const part = (elapsed: number, from: number, length: number) =>
  Math.min(1, Math.max(0, (elapsed - from) / length));
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const spring = (t: number) =>
  t <= 0
    ? 0
    : t >= 1
      ? 1
      : 1 - Math.exp(-6 * t) * Math.cos(t * Math.PI * 3) * (1 - t);

interface Burst {
  x: number;
  y: number;
  angle: number;
  spread: number;
  power: number;
  count: number;
  delay?: number;
}

const random = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const GRAVITY = 900;
const DRAG = 2.1;

export function Confetti({
  elapsed,
  bursts,
}: {
  elapsed: number;
  bursts: Burst[];
}) {
  const colors = useColors();
  const { width, height } = useWindowDimensions();
  const inks = [
    "#FFFFFF",
    colors.deep,
    "#D8735A",
    "#F7CDC3",
    "#FDE9A9",
    "#E49D8E",
  ];
  const pieces = bursts.flatMap((burst, b) =>
    Array.from({ length: burst.count }, (_, i) => {
      const r = (n: number) => random(b * 997 + i * 13 + n);
      const t = (elapsed - (burst.delay ?? 0)) / 1000 - r(7) * 0.08;
      const fade = Math.min(1, (2.9 - t) / 0.6);
      if (t <= 0 || fade <= 0) return null;
      const angle =
        ((burst.angle + (r(1) - 0.5) * burst.spread) * Math.PI) / 180;
      const speed = burst.power * (0.35 + 0.75 * r(2));
      const gone = (1 - Math.exp(-DRAG * t)) / DRAG;
      const fall = (GRAVITY / DRAG) * (t - gone) * (0.55 + 0.5 * r(6));
      const x =
        burst.x +
        Math.cos(angle) * speed * gone +
        Math.sin(t * (3 + 3 * r(3)) + r(4) * 6) * 9 * Math.min(1, t);
      const y = burst.y - Math.sin(angle) * speed * gone + fall;
      if (y > height + 20 || x < -20 || x > width + 20) return null;
      const size = 7 + 6 * r(5);
      const turn = (r(8) - 0.5) * 900 * t + r(9) * 360;
      const flip = Math.cos(t * (5 + 6 * r(10)) + r(11) * 6);
      const isRound = r(12) < 0.25;
      return (
        <View
          key={`${b.toString()}-${i.toString()}`}
          style={{
            position: "absolute",
            left: x - size / 2,
            top: y - size / 2,
            width: size,
            height: isRound ? size : size * 0.62,
            borderRadius: isRound ? size : 2,
            opacity: fade,
            backgroundColor: inks[i % inks.length],
            transform: [
              { rotate: `${turn.toFixed(1)}deg` },
              { scaleY: isRound ? 1 : flip },
            ],
          }}
        />
      );
    }),
  );
  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width,
        height,
        zIndex: 9,
      }}
    >
      {pieces}
    </View>
  );
}

const CHECK = 17;

export function DrawnCheck({
  elapsed,
  size,
}: {
  elapsed: number;
  size: number;
}) {
  const colors = useColors();
  const ripple = part(elapsed, 60, 650);
  return (
    <View style={{ width: size, height: size }}>
      {ripple > 0 && ripple < 1 && (
        <View
          style={{
            position: "absolute",
            width: size,
            height: size,
            borderRadius: size,
            borderWidth: 4,
            borderColor: "#fff",
            opacity: 1 - ripple,
            transform: [{ scale: 1 + easeOut(ripple) * 1.5 }],
          }}
        />
      )}
      <View style={{ transform: [{ scale: spring(part(elapsed, 0, 700)) }] }}>
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={12} fill="#fff" />
          <Circle cx={12} cy={12} r={10.3} fill={colors.tick} />
          <Path
            d="M7.4 12.5l3.2 3.2 6.2-6.8"
            fill="none"
            stroke="#fff"
            strokeWidth={2.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[CHECK, CHECK]}
            strokeDashoffset={CHECK * (1 - easeOut(part(elapsed, 200, 380)))}
            opacity={elapsed > 200 ? 1 : 0}
          />
        </Svg>
      </View>
    </View>
  );
}

const MEDALS = ["#F2C14E", "#C9CDD3", "#D39A6A"];

export const Medal = ({ place }: { place: number }): ReactNode =>
  place <= 3 && (
    <Svg width={34} height={40} viewBox="0 0 34 40">
      <Path d="M9 2h7l4 14h-8zM25 2h-7l-4 14h8z" fill="#F7CDC3" />
      <Circle cx={17} cy={26} r={12.5} fill={MEDALS[place - 1]} />
      <Circle
        cx={17}
        cy={26}
        r={9}
        fill="none"
        stroke="#121014"
        strokeOpacity={0.25}
        strokeWidth={1.5}
      />
      <Path
        d={
          [
            "M15 23l2.6-2v10",
            "M14 23.4c.4-3 6-3 6 .2 0 2.4-4 4-6 7.2h6.4",
            "M14 22.4c1-2.4 6-2 5.700 1 0 2-2 2.300-3 2.300 1.500 0 3.600.5 3.600 2.800 0 3.300-5.500 3.600-6.500 1",
          ][place - 1]
        }
        fill="none"
        stroke="#121014"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
