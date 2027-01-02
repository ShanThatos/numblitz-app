import { useState } from "react";
import { MathText } from "~/components/math/MathText";
import { Drawer, Turn } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { columnsOf, LessonChart } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Part } from "./Part";
import { Table } from "./Table";

const SIZES = { strong: 20, plain: 18, soft: 14 };

const Covered = () => (
  <View
    role="img"
    aria-label="Covered. Press to look."
    className="h-9 w-[70%] items-center justify-center rounded-lg bg-pale"
  >
    <Text className="text-soft font-bold">?</Text>
  </View>
);

const Rows = ({ chart, covered }: { chart: LessonChart; covered?: number }) => {
  const colors = useColors();
  const [peeked, setPeeked] = useState<number[]>([]);
  const columns = columnsOf(chart);
  return (
    <View className="overflow-hidden rounded-2xl border border-line bg-card">
      {chart.head && (
        <View className="flex-row items-center gap-1 border-b border-line px-2 py-2.5">
          {chart.head.map((name, i) => (
            <View key={i} style={{ flex: columns[i].share }}>
              <Text className="text-center text-[15px] font-medium">
                {name}
              </Text>
            </View>
          ))}
        </View>
      )}
      {chart.rows.map((row, i) => (
        <Pressable
          key={i}
          disabled={covered === undefined}
          onPress={() => {
            setPeeked(
              peeked.includes(i)
                ? peeked.filter((x) => x !== i)
                : [...peeked, i],
            );
          }}
          className={cn(
            "min-h-[46px] flex-row items-center gap-1 px-2 py-2.5",
            i > 0 && "border-t border-line",
          )}
        >
          {row.map((cell, j) => {
            const { look, share, isLong } = columns[j];
            return (
              <View
                key={j}
                className={isLong ? "" : "items-center"}
                style={{ flex: share }}
              >
                {covered === j && !peeked.includes(i) ? (
                  <Covered />
                ) : (
                  <MathText
                    size={isLong ? 16 : SIZES[look]}
                    weight={look === "strong" ? 700 : 400}
                    color={look === "soft" ? colors.soft : undefined}
                    align={isLong ? "left" : "center"}
                  >
                    {cell}
                  </MathText>
                )}
              </View>
            );
          })}
        </Pressable>
      ))}
    </View>
  );
};

const Folded = ({
  title,
  isOpen,
  onPress,
}: {
  title: string;
  isOpen: boolean;
  onPress: () => void;
}) => {
  const colors = useColors();
  return (
    <Pressable
      role="button"
      aria-expanded={isOpen}
      onPress={onPress}
      className="h-14 flex-row items-center justify-between rounded-2xl border border-line bg-card px-4 active:opacity-70"
    >
      <Text role="heading" aria-level={2} className="text-lg font-bold">
        {title}
      </Text>
      <Turn on={isOpen}>
        <ChevronDown size={22} color={colors.fg} />
      </Turn>
    </Pressable>
  );
};

const CoverButtons = ({
  names,
  covered,
  onCover,
}: {
  names: string[];
  covered?: number;
  onCover: (column?: number) => void;
}) => (
  <View className="flex-row gap-2">
    {names.map((name, i) => (
      <Pressable
        key={name}
        role="button"
        aria-pressed={covered === i}
        onPress={() => {
          onCover(covered === i ? undefined : i);
        }}
        className={cn(
          "h-11 flex-1 items-center justify-center rounded-xl border-[1.5px] border-line bg-card active:opacity-70",
          covered === i && "border-strong bg-strong",
        )}
      >
        <Text
          className={cn(
            "text-center text-sm leading-[15px] font-medium",
            covered === i && "text-onstrong",
          )}
        >
          {`Cover\n${name}`}
        </Text>
      </Pressable>
    ))}
  </View>
);

export const Charts = ({
  charts,
  canCover,
}: {
  charts: LessonChart[];
  canCover?: boolean;
}) => {
  const [covered, setCovered] = useState<number>();
  const [open, setOpen] = useState<number>();
  const names = canCover ? charts[0].head : undefined;
  return (
    <View className="gap-5">
      {names && (
        <CoverButtons names={names} covered={covered} onCover={setCovered} />
      )}
      {charts.map((chart, i) => {
        const { title, rows, isFolded } = chart;
        const shown =
          rows[0].length === 2 ? (
            <Table rows={rows} isStrong />
          ) : (
            <Rows
              key={covered}
              chart={names ? { ...chart, head: undefined } : chart}
              covered={covered}
            />
          );
        if (!title) return <View key={i}>{shown}</View>;
        if (!isFolded)
          return (
            <Part key={i} title={title}>
              {shown}
            </Part>
          );
        return (
          <View key={i}>
            <Folded
              title={title}
              isOpen={open === i}
              onPress={() => {
                setOpen(open === i ? undefined : i);
              }}
            />
            <Drawer open={open === i}>
              <View className="pt-1.5">{shown}</View>
            </Drawer>
          </View>
        );
      })}
    </View>
  );
};
