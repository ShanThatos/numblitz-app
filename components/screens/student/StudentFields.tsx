import { Problem } from "~/components/screens/tournament/Problem";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { ALL_GRADES } from "~/lib/tournament";
import { cn } from "~/lib/utils";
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
  /** What was left out when the button was pressed. */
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
        <Text className="text-[17px] font-semibold">Grade</Text>
        <View role="radiogroup" aria-label="Grade" className="flex-row gap-1.5">
          {ALL_GRADES.map((value) => (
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
      </View>
      <Problem>{missing === "grade" ? "Pick a grade." : ""}</Problem>
    </>
  );
}
