import { ReactNode } from "react";
import { MathText } from "~/components/math/MathText";
import { Text } from "~/components/ui/Text";
import useRoomyCards from "~/hooks/use-roomy-cards";
import useWideScreen from "~/hooks/use-wide-screen";
import { mathWidth } from "~/lib/math";
import { useColors } from "~/lib/theme";
import { LessonIdea, LessonSection } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Check } from "lucide-react-native";
import { View } from "react-native";
import { AreaBox } from "./AreaBox";
import { CHARTS } from "./charts";
import { Parts, sizeOf } from "./Lead";
import { ExampleCard, StepsCard } from "./WorkedCard";

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="gap-3">
    <Text role="heading" aria-level={2} className="text-xl font-bold">
      {title}
    </Text>
    {children}
  </View>
);

const UseWhen = ({ reasons }: { reasons: string[] }) => {
  const colors = useColors();
  return (
    <View className="gap-1.5 rounded-2xl border-2 border-coral bg-card px-3.5 py-3">
      <Text className="font-bold">Use it when</Text>
      {reasons.map((reason) => (
        <View key={reason} className="flex-row items-center gap-2">
          <Check size={18} strokeWidth={3} color={colors.fg} />
          <View className="flex-1">
            <MathText size={16}>{reason}</MathText>
          </View>
        </View>
      ))}
    </View>
  );
};

const Table = ({ rows }: { rows: [string, string][] }) => {
  const widest = Math.max(...rows.flat().map((cell) => mathWidth(cell)));
  const columns = widest > 9 ? 1 : widest > 6.5 ? 2 : Math.min(rows.length, 3);
  // The outer gap makes up for the half gap around each cell.
  return (
    <View className="rounded-[18px] border border-line bg-card p-3">
      <View className="-m-1 flex-row flex-wrap">
        {rows.map(([when, value]) => (
          <View
            key={when}
            className="p-1"
            style={{ width: `${(100 / columns).toString()}%` as `${number}%` }}
          >
            <View
              className={cn(
                "grow items-center justify-center gap-1 rounded-[10px] bg-pale px-2 py-1.5",
                columns === 1 &&
                  "flex-row flex-wrap justify-between gap-x-3 px-3",
              )}
            >
              <MathText size={15} align={columns === 1 ? "left" : "center"}>
                {when}
              </MathText>
              <MathText size={18} align={columns === 1 ? "right" : "center"}>
                {value}
              </MathText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const Sentences = ({ lines }: { lines: string[] }) => (
  <View className="gap-2">
    {lines.map((line) => (
      <MathText key={line} size={17} lineHeight={1.5}>
        {line}
      </MathText>
    ))}
  </View>
);

/** Teaches one part of the idea behind the steps. */
const Idea = ({ idea }: { idea: LessonIdea }) => (
  <Part title={idea.title}>
    <Sentences lines={idea.text} />
    {idea.box && <AreaBox {...idea.box} />}
    {idea.math && (
      <View className="items-center gap-2 rounded-2xl bg-pale px-4 py-3">
        {idea.math.map((line) => (
          <MathText key={line} size={20} align="center">
            {line}
          </MathText>
        ))}
      </View>
    )}
    {idea.after && <Sentences lines={idea.after} />}
  </Part>
);

/** The formula from the coral part again, so that nobody has to look back at it. */
const Formula = ({ formula, parts, letters }: LessonSection) => {
  const colors = useColors();
  const smallest = Math.min(24, ...(formula ?? []).map(sizeOf));
  return (
    <View className="items-center gap-3 rounded-2xl border-2 border-coral bg-card px-3 py-4">
      {formula?.map((line) => (
        <MathText
          key={line}
          size={Math.min(sizeOf(line), Math.max(18, smallest))}
          align="center"
        >
          {line}
        </MathText>
      ))}
      {parts && <Parts parts={parts} color={colors.fg} />}
      {letters && (
        <View className="items-center gap-0.5">
          {letters.map((letter) => (
            <MathText key={letter} size={16} align="center">
              {letter}
            </MathText>
          ))}
        </View>
      )}
    </View>
  );
};

/** Everything under the coral part of a trick's page. */
export function Explanation({ section }: { section: LessonSection }) {
  const roomy = useRoomyCards();
  const wide = useWideScreen();
  const { learn, table, tip, examples, why, useWhen } = section;
  const Chart = section.chart ? CHARTS[section.chart] : undefined;

  // Beside the coral part it comes first. On a phone it would then stand twice
  // in a row, so there it comes after the words that explain it.
  const formula = !!(section.formula ?? section.parts) && (
    <Formula {...section} />
  );

  return (
    <View className="gap-6">
      {wide && formula}
      {learn?.map((idea) => (
        <Idea key={idea.title} idea={idea} />
      ))}
      {!wide && learn && !!section.steps.length && formula}
      {useWhen && <UseWhen reasons={useWhen} />}
      {Chart && <Chart />}
      {!!section.steps.length && (
        <Part title={Chart ? "How to use it" : "Steps"}>
          <StepsCard worked={section} />
        </Part>
      )}
      {table && (
        <Part title={table.title}>
          <Table rows={table.rows} />
        </Part>
      )}
      {tip && (
        <View className="gap-1 rounded-2xl bg-pale px-4 py-3">
          <Text className="font-bold">Tip</Text>
          <MathText size={16} lineHeight={1.45}>
            {tip}
          </MathText>
        </View>
      )}
      {!!examples?.length && (
        <Part title="More examples">
          <View className="flex-row gap-3">
            {(roomy ? [0, 1] : [0]).map((column) => (
              <View key={column} className="flex-1 gap-3">
                {examples
                  .filter((_, i) => !roomy || i % 2 === column)
                  .map((example, i) => (
                    <ExampleCard key={i} worked={example} />
                  ))}
              </View>
            ))}
          </View>
        </Part>
      )}
      {why && !(learn && !section.steps.length) && (
        <Part title="Why it works">
          <View className="gap-1">
            {why.map((line) => (
              <MathText key={line} size={16} lineHeight={1.5}>
                {line}
              </MathText>
            ))}
          </View>
        </Part>
      )}
    </View>
  );
}
