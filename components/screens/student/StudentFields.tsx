import { Problem } from "~/components/screens/tournament/Problem";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { ALL_GRADES } from "~/lib/tournament";
import { Pressable, View } from "react-native";

export function StudentFields({
  label = "Student’s Name",
  name,
  grade,
  missing,
  onChangeName,
  onChangeGrade,
}: {
  label?: string;
  name: string;
  grade: number | undefined;
  missing?: "name" | "grade";
  onChangeName: (name: string) => void;
  onChangeGrade: (grade: number) => void;
}) {
  return (
    <>
      <TextField
        label={label}
        // Not `value`: on iOS that can lose letters that are typed quickly.
        // Later changes of `name` don't reach the box (see `TextField`).
        defaultValue={name}
        onChangeText={onChangeName}
        maxLength={40}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="off"
      />
      <Problem>{missing === "name" ? "Add a name." : ""}</Problem>
      <View className="gap-1.5">
        <Text className="font-semibold text-[17px]">Grade</Text>
        <View role="radiogroup" aria-label="Grade" className="flex-row gap-1.5">
          {ALL_GRADES.map((value) => (
            <Pressable
              key={value}
              role="radio"
              aria-checked={grade === value}
              onPress={() => {
                onChangeGrade(value);
              }}
              className="group h-12 flex-1 items-center justify-center rounded-xl border border-line bg-card active:scale-[0.95] active:opacity-70 aria-checked:border-strong aria-checked:bg-strong"
            >
              <Text className="font-semibold text-[17px] chosen:text-onstrong">
                {value}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Problem>{missing === "grade" ? "Pick a grade." : ""}</Problem>
    </>
  );
}
