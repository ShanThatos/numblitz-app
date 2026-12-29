import { memo, useMemo } from "react";
import { Figure, FigureColor } from "~/lib/figure";
import { Drawing, layoutFigure } from "~/lib/figure/layout";
import { toPath } from "~/lib/latex/layout";
import { Colors, tileColors, useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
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

/** On a white or a dark card. */
const COLORS: Record<FigureColor, [light: string, dark: string]> = {
  red: ["#C62828", "#FF8A80"],
  blue: ["#1D4ED8", "#8AB4FF"],
  green: ["#15803D", "#6EE7A0"],
  gold: ["#A16207", "#FACC4B"],
  gray: ["#8A7B78", "#A8938E"],
};

/** The drawing of a question. It becomes smaller where there is less room than it needs. */
export const FigureView = memo(function FigureView({
  figure,
  paper,
  centered,
  onTile = false,
  size = SIZE,
  maxHeight = Infinity,
}: {
  figure: Figure;
  centered?: boolean;
  /** The color behind it. With it, a line is cut where a letter stands on it. */
  paper?: keyof Colors;
  /** On the coral of a quiz, where a tile is light in dark mode too. */
  onTile?: boolean;
  /** Of its letters. */
  size?: number;
  maxHeight?: number;
}) {
  const modeColors = useColors();
  const colors = onTile ? tileColors : modeColors;
  const isDark = useColorScheme().colorScheme === "dark" && !onTile;
  const drawing = useMemo(() => readFigure(figure), [figure]);
  if (!drawing) return <MathText>{figure.about}</MathText>;
  const { width, height, strokes, labels } = drawing;
  const tint = (color: FigureColor) => COLORS[color][isDark ? 1 : 0];
  return (
    // On iPhones the height would come from the whole width if `maxWidth` limited it, which left large
    // gaps around narrow drawings. In a row it comes from the width that the drawing gets.
    <View
      className={cn(
        "w-full flex-row items-start",
        centered && "justify-center",
      )}
    >
      <View
        accessible
        role="img"
        accessibilityLabel={figure.about.replaceAll("$", "")}
        className="shrink"
        style={{
          flexBasis: width * Math.min(size, maxHeight / height),
          aspectRatio: width / height,
        }}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width.toString()} ${height.toString()}`}
        >
          {strokes.map(({ path, width: thickness, dash, ink, color }, i) =>
            thickness ? (
              <Path
                key={i}
                d={path}
                fill="none"
                stroke={
                  color
                    ? tint(color)
                    : ink === "faint"
                      ? colors.soft
                      : colors.fg
                }
                strokeWidth={thickness}
                strokeLinejoin="round"
                strokeOpacity={ink === "faint" ? 0.6 : 1}
                strokeDasharray={dash ? [dash, dash * 0.8] : undefined}
              />
            ) : (
              <Path
                key={i}
                d={path}
                fill={
                  color
                    ? tint(color)
                    : ink === "shade"
                      ? colors.coral
                      : colors.fg
                }
                // Light letters on it must stay readable.
                fillOpacity={
                  ink !== "shade" ? 1 : color ? 0.35 : isDark ? 0.5 : 1
                }
                fillRule="evenodd"
              />
            ),
          )}
          {labels.map(({ box, x, y, color }, i) => (
            <G
              key={i}
              transform={`translate(${x.toString()} ${(y - box.height).toString()}) scale(0.001)`}
            >
              {paper && (
                <Path
                  d={toPath(box.shapes, box.height)}
                  stroke={colors[paper]}
                  strokeWidth={260}
                  strokeLinejoin="round"
                  strokeOpacity={0.85}
                />
              )}
              <Path
                d={toPath(box.shapes, box.height)}
                fill={color ? tint(color) : colors.fg}
              />
            </G>
          ))}
        </Svg>
      </View>
    </View>
  );
});
