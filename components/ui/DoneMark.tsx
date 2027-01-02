import { DONE_SCORE } from "~/api/scores";
import { useColors } from "~/lib/theme";
import Svg, { Circle, Path } from "react-native-svg";

export function DoneMark({ score, size }: { score?: number; size: number }) {
  const colors = useColors();
  if (score === undefined) return null;
  const style = { flexShrink: 0 };
  if (score >= DONE_SCORE) {
    return (
      <Svg
        aria-hidden
        style={style}
        width={size}
        height={size}
        viewBox="0 0 24 24"
      >
        <Circle cx={12} cy={12} r={12} fill={colors.tick} />
        <Path
          d="M6.8 12.6l3.6 3.6 7-7.6"
          fill="none"
          stroke="#fff"
          strokeWidth={2.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  const around = 2 * Math.PI * 10.25;
  return (
    <Svg
      aria-hidden
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
    >
      <Circle
        cx={12}
        cy={12}
        r={10.25}
        fill="none"
        stroke={colors.line}
        strokeWidth={3.5}
      />
      <Circle
        cx={12}
        cy={12}
        r={10.25}
        fill="none"
        stroke={colors.tick}
        strokeWidth={3.5}
        strokeDasharray={[(around * Math.max(score, 10)) / 100, around]}
        transform="rotate(-90 12 12)"
      />
    </Svg>
  );
}
