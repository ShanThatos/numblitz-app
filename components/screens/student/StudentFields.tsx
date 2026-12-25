import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

const PER_ROW = 8;

export function StudentFields({
  name,
  grade,
  highestGrade,
  onChangeName,
  onChangeGrade,
}: {
  name: string;
  grade: number | undefined;
  highestGrade: number;
  onChangeName: (name: string) => void;
  onChangeGrade: (grade: number) => void;
}) {
  const grades = Array.from({ length: highestGrade }, (_, i) => i + 1);
  // As few rows as fit, all of the same length.
  const rows = Math.ceil(highestGrade / PER_ROW);
  const perRow = Math.ceil(highestGrade / rows);
  return (
    <>
      <TextField
        label="Student’s name"
        // Not `value`: on iOS that can lose letters that are typed quickly.
        // Later changes of `name` don't reach the box (see `TextField`).
        defaultValue={name}
        onChangeText={onChangeName}
        maxLength={40}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="off"
      />
      <View className="gap-1.5">
        <Text className="text-[17px] font-semibold">Grade</Text>
        <View role="radiogroup" aria-label="Grade" className="gap-1.5">
          {Array.from({ length: rows }, (_, row) => (
            <View key={row} className="flex-row gap-1.5">
              {grades.slice(row * perRow, (row + 1) * perRow).map((value) => (
                <Pressable
                  key={value}
                  role="radio"
                  aria-checked={grade === value}
                  onPress={() => {
                    onChangeGrade(value);
                  }}
                  className={cn(
                    "h-12 flex-1 items-center justify-center rounded-xl border active:opacity-70",
                    grade === value
                      ? "border-strong bg-strong"
                      : "border-line bg-card",
                  )}
                >
                  <Text
                    className={cn(
                      "text-[17px] font-semibold",
                      grade === value && "text-onstrong",
                    )}
                  >
                    {value}
                  </Text>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      </View>
    </>
  );
}
