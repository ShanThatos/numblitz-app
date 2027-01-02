import { MathText } from "~/components/math/MathText";
import { mathWidth } from "~/lib/math";
import { cn } from "~/lib/utils";
import { View } from "react-native";

const MANY_ROWS = 6;

const columnsFor = (rows: string[][]) => {
  const widest = Math.max(...rows.flat().map((cell) => mathWidth(cell)));
  if (widest > 9) return 1;
  if (widest > 6.5) return 2;
  return Math.min(rows.length, rows.length > MANY_ROWS && widest < 3.5 ? 4 : 3);
};

/** Cards with two cells each: what it is above, its value below. */
export const Table = ({
  rows,
  isStrong,
}: {
  rows: string[][];
  isStrong?: boolean;
}) => {
  const columns = columnsFor(rows);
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
                columns === 4 && "px-0",
              )}
            >
              <MathText size={15} align={columns === 1 ? "left" : "center"}>
                {when}
              </MathText>
              <MathText
                size={isStrong ? 19 : 18}
                weight={isStrong ? 700 : 400}
                align={columns === 1 ? "right" : "center"}
              >
                {value}
              </MathText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};
