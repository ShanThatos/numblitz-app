import { Fragment, memo, ReactNode } from "react";
import { fontFamily, FontWeight } from "~/components/ui/Text";
import { MathNode, parseNotation, toSpeech } from "~/lib/math";
import { useColors } from "~/lib/theme";
import { Text, View } from "react-native";

export interface MathsProps {
  /** In the app's own notation, or already read into nodes. */
  children: string | MathNode[];
  size?: number;
  weight?: FontWeight;
  color?: string;
  align?: "left" | "center" | "right";
  lineHeight?: number;
}

interface InkProps {
  size: number;
  weight: FontWeight;
  color: string;
}

const Ink = ({
  size,
  weight,
  color,
  lineHeight = 1.25,
  children,
}: InkProps & { lineHeight?: number; children: string }) => (
  <Text
    style={{
      color,
      fontFamily: fontFamily(weight),
      fontSize: size,
      lineHeight: size * lineHeight,
    }}
  >
    {children}
  </Text>
);

const Fraction = ({
  node,
  ...ink
}: InkProps & { node: Extract<MathNode, { type: "frac" }> }) => {
  const size = ink.size * 0.84;
  return (
    <View style={{ alignItems: "stretch", marginHorizontal: ink.size * 0.08 }}>
      {[node.top, node.bottom].map((part, index) => (
        <Fragment key={index}>
          {index === 1 && (
            <View
              style={{
                height: Math.max(1.5, ink.size * 0.07),
                backgroundColor: ink.color,
              }}
            />
          )}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "center",
              paddingHorizontal: size * 0.14,
            }}
          >
            <Nodes {...ink} size={size} nodes={part} lineHeight={1.12} />
          </View>
        </Fragment>
      ))}
    </View>
  );
};

const Nodes = ({
  nodes,
  lineHeight,
  ...ink
}: InkProps & { nodes: MathNode[]; lineHeight?: number }): ReactNode =>
  nodes.map((node, index) => {
    switch (node.type) {
      case "frac":
        return <Fraction key={index} node={node} {...ink} />;
      case "over":
        return (
          <View
            key={index}
            style={{
              borderTopWidth: Math.max(1.5, ink.size * 0.07),
              borderColor: ink.color,
            }}
          >
            <Ink {...ink} lineHeight={1.05}>
              {node.text}
            </Ink>
          </View>
        );
      case "text":
        return (
          <Ink key={index} {...ink} lineHeight={lineHeight}>
            {node.text}
          </Ink>
        );
      default:
        return (
          <View
            key={index}
            style={{
              transform: [
                { translateY: ink.size * (node.type === "sup" ? -0.32 : 0.28) },
              ],
            }}
          >
            <Ink {...ink} size={ink.size * 0.62}>
              {node.text}
            </Ink>
          </View>
        );
    }
  });

/** Splits at the spaces, so that a long line can continue on the next one. */
const splitWords = (nodes: MathNode[]) => {
  const words: MathNode[][] = [[]];
  for (const node of nodes) {
    if (node.type !== "text") {
      words[words.length - 1].push(node);
      continue;
    }
    for (const [index, part] of node.text.split(" ").entries()) {
      if (index) words.push([]);
      if (part) words[words.length - 1].push({ type: "text", text: part });
    }
  }
  return words.filter((word) => word.length);
};

const JUSTIFY = {
  left: "flex-start",
  center: "center",
  right: "flex-end",
} as const;

export const Maths = memo(function Maths({
  children,
  size = 17,
  weight = 400,
  color,
  align = "left",
  lineHeight = 1.35,
}: MathsProps) {
  const colors = useColors();
  const ink = { size, weight, color: color ?? colors.fg };
  const nodes =
    typeof children === "string" ? parseNotation(children) : children;

  if (nodes.every((node) => node.type === "text")) {
    return (
      <Text
        style={{
          color: ink.color,
          fontFamily: fontFamily(weight),
          fontSize: size,
          lineHeight: size * lineHeight,
          textAlign: align,
        }}
      >
        {nodes.map((node) => node.text).join("")}
      </Text>
    );
  }

  return (
    <View
      accessible
      accessibilityLabel={toSpeech(nodes)}
      role="img"
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: JUSTIFY[align],
        columnGap: size * 0.27,
        rowGap: size * 0.15,
      }}
    >
      {splitWords(nodes).map((word, index) => (
        <View
          key={index}
          style={{ flexDirection: "row", alignItems: "center" }}
        >
          <Nodes {...ink} nodes={word} />
        </View>
      ))}
    </View>
  );
});
