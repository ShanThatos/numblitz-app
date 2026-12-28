// What every drawing on a trick's page is made of.
// SVG shapes have an x and a y. Only the ones that every React Native view has are deprecated.
/* eslint-disable @typescript-eslint/no-deprecated */
import { ReactNode } from "react";
import { fontFamily } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import palettes from "~/lib/theme.json";
import { View } from "react-native";
import Svg, { Text as SvgText } from "react-native-svg";

// Pictures stand on coral, in light and in dark.
export const INK = "#121014";
/** Of filled shapes. It is the same in both modes. */
export const DEEP = palettes.light.deep;
/** Inside a drawing: white, but softer in dark mode. `Picture` sets it. */
export const WHITE = "currentColor";
export const BROWN = "#9C503E";
export const CORAL = "#D8735A";

export const Label = ({
  x,
  y,
  size = 16,
  color = INK,
  anchor = "middle",
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  anchor?: "start" | "middle" | "end";
  children: string | number;
}) => (
  <SvgText
    x={x}
    y={y}
    fontSize={size}
    fontFamily={fontFamily(700)}
    fill={color}
    textAnchor={anchor}
  >
    {children}
  </SvgText>
);

export const Picture = ({
  width,
  height,
  label,
  children,
}: {
  width: number;
  height: number;
  /** What a screen reader says. */
  label: string;
  children: ReactNode;
}) => (
  <View role="img" aria-label={label} className="self-center">
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${width.toString()} ${height.toString()}`}
      style={{ maxWidth: "100%" }}
      color={useColors().tile}
    >
      {children}
    </Svg>
  </View>
);
