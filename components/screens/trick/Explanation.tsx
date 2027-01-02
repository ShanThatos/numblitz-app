import { MathText } from "~/components/math/MathText";
import { Icon } from "~/components/ui/Icon";
import { Text } from "~/components/ui/Text";
import useRoomyCards from "~/hooks/use-roomy-cards";
import useWideScreen from "~/hooks/use-wide-screen";
import { useColors } from "~/lib/theme";
import { LessonIdea, LessonSection } from "~/lib/trickPage";
import { Check } from "lucide-react-native";
import { View } from "react-native";
import { AreaBox } from "./AreaBox";
import { Charts } from "./Charts";
import { Parts, sizeOf } from "./Lead";
import { MovingPictureCard } from "./MovingPictureCard";
import { CHARTS } from "./oldCharts";
import { Part } from "./Part";
import { Table } from "./Table";
import { ExampleCard, StepsCard } from "./WorkedCard";

const UseWhen = ({ reasons }: { reasons: string[] }) => {
  return (
    <View className="gap-1.5 rounded-2xl border-2 border-coral bg-card px-3.5 py-3">
      <Text className="font-bold">Use It When</Text>
      {reasons.map((reason) => (
        <View key={reason} className="flex-row items-center gap-2">
          <Icon as={Check} size={18} strokeWidth={3} className="text-fg" />
          <View className="flex-1">
            <MathText size={16}>{reason}</MathText>
          </View>
        </View>
      ))}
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

const Idea = ({ idea }: { idea: LessonIdea }) => (
  <Part title={idea.title}>
    <Sentences lines={idea.text} />
    {idea.moving ? (
      <MovingPictureCard picture={idea.moving} />
    ) : (
      idea.box && <AreaBox {...idea.box} />
    )}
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

export function Explanation({ section }: { section: LessonSection }) {
  const roomy = useRoomyCards();
  const wide = useWideScreen();
  const { learn, charts, table, tip, examples, why, useWhen } = section;
  const Chart = !charts && section.chart ? CHARTS[section.chart] : undefined;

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
      {charts && <Charts charts={charts} canCover={section.canCover} />}
      {Chart && <Chart />}
      {!!section.steps.length && (
        <Part title={(charts ?? Chart) ? "How to Use It" : "Steps"}>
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
        <Part title="More Examples">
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
      {why && (
        <Part title="Why It Works">
          {section.moving ? (
            <MovingPictureCard picture={section.moving} />
          ) : (
            <View className="gap-1">
              {why.map((line) => (
                <MathText key={line} size={16} lineHeight={1.5}>
                  {line}
                </MathText>
              ))}
            </View>
          )}
        </Part>
      )}
    </View>
  );
}
