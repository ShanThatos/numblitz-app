import { memo, useMemo } from "react";
import { Figure } from "~/lib/figure";
import { Drawing, layoutFigure } from "~/lib/figure/layout";
import { toPath } from "~/lib/latex/layout";
import { useColors } from "~/lib/theme";
import { useColorScheme } from "nativewind";
import { View } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import { MathText } from "./MathText";

const SIZE = 16;

const readFigure = (figure: Figure): Drawing | null => {
  try {
    return layoutFigure(figure);
  } catch (error) {
    // The words say what it shows.
    console.error(error);
    return null;
  }
};

/** The drawing of a question. It becomes smaller where there is less room than it needs. */
export const FigureView = memo(function FigureView({
  figure,
}: {
  figure: Figure;
}) {
  const colors = useColors();
  const isDark = useColorScheme().colorScheme === "dark";
  const drawing = useMemo(() => readFigure(figure), [figure]);
  if (!drawing) return <MathText>{figure.about}</MathText>;
  const { width, height, strokes, labels } = drawing;
  return (
    <View
      accessible
      role="img"
      accessibilityLabel={figure.about.replaceAll("$", "")}
      className="w-full"
      style={{ maxWidth: width * SIZE, aspectRatio: width / height }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width.toString()} ${height.toString()}`}
      >
        {strokes.map(({ path, width: thickness, dash, ink }, i) =>
          thickness ? (
            <Path
              key={i}
              d={path}
              fill="none"
              stroke={ink === "faint" ? colors.soft : colors.fg}
              strokeWidth={thickness}
              strokeLinejoin="round"
              strokeOpacity={ink === "faint" ? 0.6 : 1}
              strokeDasharray={dash ? [dash, dash * 0.8] : undefined}
            />
          ) : (
            <Path
              key={i}
              d={path}
              fill={ink === "shade" ? colors.coral : colors.fg}
              // Light letters on it must stay readable.
              fillOpacity={ink === "shade" && isDark ? 0.5 : 1}
              fillRule="evenodd"
            />
          ),
        )}
        {labels.map(({ box, x, y }, i) => (
          <G
            key={i}
            transform={`translate(${x.toString()} ${(y - box.height).toString()}) scale(0.001)`}
          >
            <Path d={toPath(box.shapes, box.height)} fill={colors.fg} />
          </G>
        ))}
      </Svg>
    </View>
  );
});
