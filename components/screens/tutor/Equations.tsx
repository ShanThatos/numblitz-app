import { MathText } from "~/components/math/MathText";
import { widthBeforeRelation } from "~/lib/latex/layout";
import { parseTex } from "~/lib/latex/parse";
import { View } from "react-native";

const SIZE = 22;
const MOST_INDENT = 140;

export const widthBefore = (equation: string) =>
  widthBeforeRelation(parseTex(equation.slice(1, -1)) ?? [], 400);

export const Equations = ({ lines }: { lines: string[] }) => {
  const widths = lines.map((line) => widthBefore(line) * SIZE);
  const widest = Math.min(MOST_INDENT, Math.max(...widths));
  return (
    <View className="gap-3 rounded-[18px] border border-line bg-card px-5 py-4">
      {lines.map((line, i) => (
        <View
          key={i}
          style={{
            paddingLeft: widths[i] ? Math.max(0, widest - widths[i]) : 0,
          }}
        >
          <MathText size={SIZE}>{line}</MathText>
        </View>
      ))}
    </View>
  );
};
