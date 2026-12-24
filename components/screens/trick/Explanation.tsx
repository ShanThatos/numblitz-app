import { ReactNode } from "react";
import { AnswerTiles } from "~/components/math/AnswerTiles";
import { Maths } from "~/components/math/Maths";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { parseSoFar, TrickSection, TrickStep } from "~/lib/trickPage";
import { Check } from "lucide-react-native";
import { View } from "react-native";
import { CHARTS } from "./charts";

const Heading = ({ children }: { children: string }) => (
  <Text role="heading" aria-level={2} className="text-xl font-bold">
    {children}
  </Text>
);

const Box = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="gap-2.5 rounded-2xl border border-line bg-card px-4 py-3.5">
    <Text className="font-bold">{title}</Text>
    {children}
  </View>
);

const UseWhen = ({ reasons }: { reasons: string[] }) => {
  const colors = useColors();
  return (
    <View className="gap-1.5 rounded-2xl border-2 border-fg bg-card px-3.5 py-3">
      <Text className="font-bold">Use it when</Text>
      {reasons.map((reason) => (
        <View key={reason} className="flex-row items-center gap-2">
          <Check size={18} strokeWidth={3} color={colors.fg} />
          <View className="flex-1">
            <Maths size={16}>{reason}</Maths>
          </View>
        </View>
      ))}
    </View>
  );
};

const Step = ({ step, number }: { step: TrickStep; number: number }) => {
  const tiles = step.soFar ? parseSoFar(step.soFar) : [];
  const size = tiles.length > 7 ? 20 : tiles.length > 5 ? 25 : 29;
  return (
    <View className="flex-row gap-3">
      <View className="h-[30px] w-[30px] items-center justify-center rounded-[10px] bg-coral">
        <Text className="text-ink font-bold">{number}</Text>
      </View>
      <View className="flex-1 gap-[7px] pt-[3px]">
        <Maths size={17}>{step.do}</Maths>
        <View className="flex-row flex-wrap items-center justify-between gap-2.5">
          <View className="gap-1">
            {step.math?.map((line, i) => (
              <Maths key={i} size={19} weight={600}>
                {line}
              </Maths>
            ))}
          </View>
          {!!tiles.length && <AnswerTiles tiles={tiles} size={size} />}
        </View>
      </View>
    </View>
  );
};

/** Everything under the coral part of a trick's page. */
export function Explanation({ section }: { section: TrickSection }) {
  const colors = useColors();
  const { steps, answer, table, rule, tip, examples, why, useWhen } = section;
  const Chart = section.chart ? CHARTS[section.chart] : undefined;

  return (
    <View className="gap-[18px]">
      {useWhen && <UseWhen reasons={useWhen} />}
      {Chart && <Chart />}
      {steps && (
        <>
          {Chart ? (
            <View className="gap-1.5 pt-2">
              <Heading>Try one</Heading>
              <Maths size={24} weight={700}>
                {section.problem ?? ""}
              </Maths>
            </View>
          ) : (
            <Heading>How to do it</Heading>
          )}
          {steps.map((step, i) => (
            <Step key={i} step={step} number={i + 1} />
          ))}
        </>
      )}
      {steps && answer && (
        <View className="min-h-[54px] flex-row items-center justify-between gap-3 rounded-2xl bg-strong px-[18px] py-2.5">
          <Text className="text-[17px] text-onstrong">Answer</Text>
          <Maths size={26} weight={700} color={colors.onstrong}>
            {answer}
          </Maths>
        </View>
      )}
      {table && (
        <Box title={table.title}>
          <View className="-m-1 flex-row flex-wrap">
            {table.rows.map(([when, value]) => (
              <View
                key={when}
                className="p-1"
                style={{
                  width:
                    table.rows.length > 4
                      ? "33.33%"
                      : (`${(100 / table.rows.length).toString()}%` as `${number}%`),
                }}
              >
                <View className="min-h-[52px] items-center justify-center rounded-[10px] bg-pale py-1">
                  <Maths size={14}>{when}</Maths>
                  <Maths size={18} weight={700}>
                    {value}
                  </Maths>
                </View>
              </View>
            ))}
          </View>
        </Box>
      )}
      {rule && (
        <Box title="The rule">
          <Maths size={20} weight={600}>
            {rule}
          </Maths>
        </Box>
      )}
      {tip && (
        <View className="gap-1 rounded-2xl bg-pale px-4 py-3">
          <Text className="font-bold">Tip</Text>
          <Maths size={16} lineHeight={1.45}>
            {tip}
          </Maths>
        </View>
      )}
      {examples?.map(({ problem, lines, answer }) => (
        <View key={problem} className="gap-2 border-t border-line pt-3.5">
          <View className="flex-row items-center justify-between gap-2.5">
            <View className="shrink">
              <Maths size={20} weight={700}>
                {problem}
              </Maths>
            </View>
            <Maths size={20} weight={700}>
              {answer}
            </Maths>
          </View>
          <View className="gap-1">
            {lines.map((line, i) => (
              <Maths key={i} size={17} color={colors.soft}>
                {line}
              </Maths>
            ))}
          </View>
        </View>
      ))}
      {why && (
        <View className="gap-2 border-t border-line pt-3.5">
          <Text className="text-[17px] font-bold">Why it works</Text>
          <Maths size={16} lineHeight={1.5}>
            {why}
          </Maths>
        </View>
      )}
    </View>
  );
}
