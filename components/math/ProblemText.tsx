import { useMemo } from "react";
import { KatexWebView } from "~/components/views/katex";
import { mathWidth, parseLatex } from "~/lib/math";
import { useColors } from "~/lib/theme";
import { View } from "react-native";
import { Maths, MathsProps } from "./Maths";

interface ProblemTextProps extends Omit<MathsProps, "children" | "size"> {
  /** As the server sends it, with LaTeX between dollar signs. */
  children: string;
  /** A size, or one that depends on roughly how many digits wide it is. */
  size: number | ((width: number) => number);
}

/** A problem or an answer from the server. */
export function ProblemText({ children, size, ...props }: ProblemTextProps) {
  const colors = useColors();
  const nodes = useMemo(() => parseLatex(children), [children]);
  const fontSize =
    typeof size === "number"
      ? size
      : size(nodes ? mathWidth(nodes) : children.length);

  if (nodes) {
    return (
      <Maths {...props} size={fontSize}>
        {nodes}
      </Maths>
    );
  }
  return (
    <View className="w-full">
      <KatexWebView
        source={children}
        options={{
          fontSize: `${fontSize.toString()}px`,
          color: props.color ?? colors.fg,
          align: props.align,
          textAlign: props.align,
        }}
      />
    </View>
  );
}
