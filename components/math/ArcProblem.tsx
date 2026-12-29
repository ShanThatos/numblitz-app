import { toPath } from "~/lib/latex/layout";
import { useColors } from "~/lib/theme";
import { layoutProblem } from "~/lib/trickPage";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

const TOP = 1.35;
const BOTTOM = 0.62;

/** A problem with an arc between the digits, or parts, that a step multiplies. */
export function ArcProblem({
  problem,
  pairs,
  size,
}: {
  problem: string;
  pairs: [number[], number[]][];
  size: number;
}) {
  const colors = useColors();
  const box = layoutProblem(problem);
  if (!box) return null;
  const digits = box.shapes.filter(({ char }) => char && /\d/.test(char));
  const used = pairs.flat(2).map((index) => digits[index]);
  const middle = (part: number[]) => {
    const [first, last] = [digits[part[0]], digits[part[part.length - 1]]];
    return 500 * (first.x + last.x + last.width);
  };
  return (
    <View aria-hidden>
      <Svg
        width={box.width * size}
        height={(TOP + BOTTOM) * size}
        viewBox={`0 0 ${(box.width * 1000).toString()} ${((TOP + BOTTOM) * 1000).toString()}`}
      >
        <Path
          d={toPath(
            box.shapes.filter((shape) => !used.includes(shape)),
            TOP,
          )}
          fill={colors.soft}
          opacity={0.55}
        />
        <Path d={toPath(used, TOP)} fill={colors.fg} />
        {pairs.map(([from, to], i) => {
          // The second arc goes below, so that they don't cross.
          const y = 1000 * (i ? TOP + 0.13 : TOP - 0.78);
          const bend = i ? 650 : -800;
          return (
            <Path
              key={i}
              d={`M${middle(from).toString()} ${y.toString()}Q${((middle(from) + middle(to)) / 2).toString()} ${(y + bend).toString()} ${middle(to).toString()} ${y.toString()}`}
              stroke={colors.tick}
              strokeWidth={90}
              strokeLinecap="round"
              fill="none"
            />
          );
        })}
      </Svg>
    </View>
  );
}
