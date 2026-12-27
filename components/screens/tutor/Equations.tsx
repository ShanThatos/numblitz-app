import { MathText } from "~/components/math/MathText";
import { widthBeforeRelation } from "~/lib/latex/layout";
import { parseTex } from "~/lib/latex/parse";
import { View } from "react-native";

const SIZE = 22;
/** A long left side doesn't push the others further than this. */
const MOST_INDENT = 140;

/** How wide the part before the first =, < and so on is. 0 without one. */
export const widthBefore = (equation: string) =>
  widthBeforeRelation(parseTex(equation.slice(1, -1)) ?? [], 400);

/** Lines of algebra under each other, with their equals signs in one column. */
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
