import { Fragment, memo } from "react";
import { fontFamily, FontWeight, Text } from "~/components/ui/Text";
import { KatexWebView } from "~/components/views/katex";
import { Box, toPath } from "~/lib/latex/layout";
import { MathPiece, parseMathText } from "~/lib/math";
import { useColors } from "~/lib/theme";
import { Text as NativeText, View } from "react-native";
import Svg, { Path } from "react-native-svg";

export interface MathTextProps {
  /** With LaTeX between dollar signs and **bold** words. */
  children: string;
  size?: number;
  weight?: FontWeight;
  color?: string;
  align?: "left" | "center" | "right";
  lineHeight?: number;
  /** Never breaks words. iOS may break a label whose width it rounded down. */
  isOneLine?: boolean;
}

/** Draws a formula, with its baseline `top` below its upper edge. */
export const Formula = ({
  box,
  size,
  color,
  weight,
  top = Math.max(0.75, box.height + 0.05),
  bottom = Math.max(0.1, box.depth + 0.05),
}: {
  box: Box;
  size: number;
  color: string;
  weight: FontWeight;
  top?: number;
  bottom?: number;
}) => {
  const colors = useColors();
  const groups = [false, true].flatMap((marked) =>
    [false, true].map((isThin) => ({
      ink: marked ? colors.tick : color,
      isThin,
      shapes: box.shapes.filter(
        (shape) =>
          !!shape.marked === marked &&
          (!!shape.thin && weight >= 600) === isThin,
      ),
    })),
  );
  const height = top + bottom;
  return (
    <Svg
      width={box.width * size}
      height={height * size}
      viewBox={`0 0 ${(box.width * 1000).toString()} ${(height * 1000).toString()}`}
      style={{ overflow: "visible" }}
    >
      {groups.map(
        ({ shapes, ink, isThin }, i) =>
          !!shapes.length && (
            <Path
              key={i}
              d={toPath(shapes, top)}
              fill={ink}
              {...(isThin && { stroke: ink, strokeWidth: 30 })}
            />
          ),
      )}
    </Svg>
  );
};

const JUSTIFY = {
  left: "flex-start",
  center: "center",
  right: "flex-end",
} as const;

// Where Lexend's baseline is in a line of 1.25 times its size.
const LINE = 1.25;
const BASELINE = 1;

/** Words and formulas that stand on one line, and continue on the next. */
export const MathText = memo(function MathText({
  children,
  size = 17,
  weight = 400,
  color,
  align = "left",
  lineHeight = 1.4,
  isOneLine,
}: MathTextProps) {
  const colors = useColors();
  const ink = color ?? colors.fg;
  const line = parseMathText(children, weight);
  if (!line) {
    return (
      <View className="w-full">
        <KatexWebView
          source={children}
          options={{
            fontSize: `${(size * 1.12).toString()}px`,
            color: ink,
            align,
            textAlign: align,
          }}
        />
      </View>
    );
  }

  const style = {
    color: ink,
    fontFamily: fontFamily(weight),
    fontSize: size,
    textAlign: align,
  };
  const boxes = line.words
    .flat()
    .flatMap((piece) => (piece.type === "tex" ? piece.boxes : []));
  if (!boxes.length) {
    return (
      <NativeText
        style={{ ...style, lineHeight: size * lineHeight }}
        {...(isOneLine && { numberOfLines: 1, ellipsizeMode: "clip" })}
      >
        {line.words.map((word, i) => (
          <Fragment key={i}>
            {i ? " " : ""}
            {word.map(
              (piece, j) =>
                piece.type === "text" &&
                (piece.bold ? (
                  <NativeText key={j} style={{ fontFamily: fontFamily(700) }}>
                    {piece.text}
                  </NativeText>
                ) : (
                  piece.text
                )),
            )}
          </Fragment>
        ))}
      </NativeText>
    );
  }

  // The same for every line, so that all baselines match.
  const top = Math.max(BASELINE, ...boxes.map((box) => box.height + 0.04));
  const bottom = Math.max(
    LINE - BASELINE,
    ...boxes.map((box) => box.depth + 0.04),
  );
  const draw = (piece: MathPiece, key: number) =>
    piece.type === "text" ? (
      <Text
        key={key}
        style={{
          ...style,
          ...(piece.bold && { fontFamily: fontFamily(700) }),
          lineHeight: size * LINE,
          marginTop: size * (top - BASELINE),
        }}
      >
        {piece.text}
      </Text>
    ) : (
      piece.boxes.map((box, i) => (
        <Formula
          key={`${key.toString()}-${i.toString()}`}
          box={box}
          size={size}
          color={ink}
          weight={weight}
          top={top}
          bottom={bottom}
        />
      ))
    );

  return (
    <View
      accessible
      accessibilityLabel={line.speech}
      role="img"
      style={{
        flexDirection: "row",
        flexWrap: isOneLine ? "nowrap" : "wrap",
        justifyContent: JUSTIFY[align],
        columnGap: size * 0.27,
        rowGap: Math.max(0, size * (lineHeight - LINE)),
      }}
    >
      {line.words.map((word, index) => {
        // A long formula may continue on the next line after a sign.
        const isLong = word.some(
          (piece) => piece.type === "tex" && piece.boxes.length > 1,
        );
        return (
          <View
            key={index}
            style={{
              flexDirection: "row",
              flexWrap: isLong ? "wrap" : "nowrap",
              flexShrink: isLong ? 1 : 0,
              justifyContent: JUSTIFY[align],
            }}
          >
            {word.map(draw)}
          </View>
        );
      })}
    </View>
  );
});
