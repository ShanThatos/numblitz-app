import { fontFamily } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { View } from "react-native";
import Svg, { Circle, Polygon, Polyline, Text } from "react-native-svg";

import type { Drawing } from "~/api/tutor";

const WIDTH = 300;
const HEIGHT = 240;
/** On the screen, however large the drawing's own units are. */
const LETTERS = 15;
const GAP = 6;

/** How far a shape reaches from its points, in the drawing's units. */
const reachOf = (
  { kind, radius = 0, text = "" }: Drawing["shapes"][number],
  unit: number,
): [number, number] =>
  kind === "text"
    ? [text.length * LETTERS * 0.31 * unit, LETTERS * 0.6 * unit]
    : kind === "circle"
      ? [radius, radius]
      : [GAP * unit, GAP * unit];

/** What the tutor draws beside its words. */
export function Sketch({ drawing }: { drawing: Drawing }) {
  const colors = useColors();
  const { width, height, about, shapes } = drawing;
  // One pixel on the screen, in the drawing's units.
  const unit = Math.max(width / WIDTH, height / HEIGHT);
  const edges = shapes.flatMap((shape) => {
    const [across, down] = reachOf(shape, unit);
    return shape.points.map((at, i): [boolean, number, number] => {
      const reach = i % 2 ? down : across;
      return [i % 2 === 0, at - reach, at + reach];
    });
  });
  const ends = (isAcross: boolean): [number, number] => {
    const mine = edges.filter(([across]) => across === isAcross);
    const from = Math.min(...mine.map(([, low]) => low));
    return [from, Math.max(...mine.map(([, , high]) => high)) - from];
  };
  const [left, wide] = ends(true);
  const [top, high] = ends(false);
  return (
    <View
      role="img"
      aria-label={about}
      className="w-full items-center rounded-[18px] border border-line bg-card p-4"
    >
      <Svg
        style={{ maxWidth: "100%" }}
        width={wide / unit}
        height={high / unit}
        viewBox={[left, top, wide, high].join(" ")}
      >
        {shapes.map(({ kind, look, points, radius, text }, i) => {
          const ink = look === "strong" ? colors.tick : colors.fg;
          const line = {
            stroke: ink,
            strokeWidth: (look === "strong" ? 3.5 : 2) * unit,
            strokeLinecap: "round",
            strokeLinejoin: "round",
            fill: look === "filled" ? colors.pale : "none",
            ...(look === "dashed" && {
              strokeDasharray: [6 * unit, 6 * unit],
            }),
          } as const;
          const [x, y] = points;
          switch (kind) {
            case "line":
              return (
                <Polyline
                  key={i}
                  points={points.join(" ")}
                  {...line}
                  fill="none"
                />
              );
            case "polygon":
              return <Polygon key={i} points={points.join(" ")} {...line} />;
            case "circle":
              return <Circle key={i} cx={x} cy={y} r={radius} {...line} />;
            case "dot":
              return <Circle key={i} cx={x} cy={y} r={4.5 * unit} fill={ink} />;
            case "text":
              return (
                <Text
                  key={i}
                  // The point is the middle of the letters.
                  transform={`translate(${[x, y + LETTERS * 0.35 * unit].join(" ")})`}
                  fontSize={LETTERS * unit}
                  fontFamily={fontFamily(600)}
                  textAnchor="middle"
                  fill={ink}
                >
                  {text}
                </Text>
              );
          }
        })}
      </Svg>
    </View>
  );
}
