import { MathText } from "~/components/math/MathText";
import { Text } from "~/components/ui/Text";
import { mathWidth } from "~/lib/math";
import { useColors } from "~/lib/theme";
import { LessonSection } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { ArrowDown, ArrowLeft } from "lucide-react-native";
import { View } from "react-native";
import { Pattern } from "./Pattern";
import { PICTURES } from "./pictures";

// This part of the page is coral in light and dark, so its text is too.
const INK = "#121014";
// Room for a formula on a small phone.
const WIDTH = 284;
const SMALLEST = 13;

/** A size at which the formula stays on one line. A sentence may take two. */
export const sizeOf = (line: string) =>
  /[=$^{]/.test(line) ? Math.min(28, WIDTH / mathWidth(line)) : 19;

export const Parts = ({
  parts,
  color = INK,
}: {
  parts: [string, string][];
  color?: string;
}) => {
  const total = parts.reduce(
    (sum, [name, math]) =>
      sum + Math.max(mathWidth(name) * 0.92, mathWidth(math)),
    0,
  );
  const size = Math.min(17, (WIDTH - 20 * (parts.length - 1)) / total);
  // Too small to read beside each other, so each gets a row.
  if (size < SMALLEST) {
    const names = parts.map(([name]) => mathWidth(name, 600) * 17 + 10);
    const width = Math.min(124, Math.max(...names));
    return (
      <View className="gap-2.5 self-stretch">
        {parts.map(([name, math], i) => (
          <View key={i} className="flex-row items-center gap-3">
            <View style={{ width }}>
              <MathText size={15} weight={600} color={color}>
                {name}
              </MathText>
            </View>
            <View className="flex-1">
              <MathText size={16} color={color}>
                {math}
              </MathText>
            </View>
          </View>
        ))}
      </View>
    );
  }
  return (
    <View className="flex-row justify-center">
      {parts.map(([name, math], i) => (
        <View
          key={i}
          className={cn("items-center gap-0.5 px-2.5", i > 0 && "border-l-2")}
          style={{ borderColor: color }}
        >
          <MathText size={size * 0.9} weight={600} color={color} align="center">
            {name}
          </MathText>
          <MathText size={size} color={color} align="center">
            {math}
          </MathText>
        </View>
      ))}
    </View>
  );
};

const Groups = ({ groups }: { groups: [string, string][] }) => {
  const colors = useColors();
  const box = (digits: string, color: string, background: string) => (
    <View
      className="h-[50px] w-[62px] items-center justify-center rounded-[14px]"
      style={{ backgroundColor: background }}
    >
      <MathText size={22} weight={700} color={color}>
        {digits}
      </MathText>
    </View>
  );
  return (
    <View className="flex-row justify-center gap-2.5">
      {groups.map(([from, to], index) => (
        <View key={index} className="items-center gap-1.5">
          {box(from, INK, colors.tile)}
          <ArrowDown size={20} strokeWidth={3} color={INK} />
          {box(to, "#fff", colors.deep)}
        </View>
      ))}
    </View>
  );
};

/** Shows the whole trick at a glance, above the steps. */
export function Lead({ section }: { section: LessonSection }) {
  const { formula, parts, letters, groups, picture, caption } = section;
  const { pattern, rightToLeft } = section;
  const smallest = Math.min(...(formula ?? []).map(sizeOf));
  const drawing = picture && PICTURES[picture];
  return (
    <View className="gap-4">
      {pattern && <Pattern pattern={pattern} />}
      {(formula ?? parts) && (
        <View className="items-center gap-4 rounded-[18px] bg-tile px-3 py-4">
          {formula?.map((line) => (
            <MathText
              key={line}
              size={Math.min(sizeOf(line), Math.max(18, smallest))}
              color={INK}
              align="center"
            >
              {line}
            </MathText>
          ))}
          {parts && <Parts parts={parts} />}
          {letters && (
            <View className="items-center gap-0.5">
              {letters.map((letter) => (
                <MathText key={letter} size={15.5} color={INK} align="center">
                  {letter}
                </MathText>
              ))}
            </View>
          )}
        </View>
      )}
      {groups && <Groups groups={groups} />}
      {drawing}
      {caption && (
        <MathText size={16} color={INK} align="center">
          {caption}
        </MathText>
      )}
      {rightToLeft && (
        <View className="flex-row items-center justify-center gap-2">
          <ArrowLeft size={20} strokeWidth={2.4} color={INK} />
          <Text className="text-[15px] text-ink font-medium">
            Write the answer from right to left
          </Text>
        </View>
      )}
    </View>
  );
}
