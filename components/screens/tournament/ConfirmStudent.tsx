import { useState } from "react";
import { Tournament, TournamentStudent } from "~/api/tournaments";
import { StudentForm } from "~/components/screens/student/StudentForm";
import { Button } from "~/components/ui/Button";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import { View } from "react-native";

/** The last page before the clock starts. */
export function ConfirmStudent({
  student,
  tournament: { minutes, subject },
  onConfirm,
}: {
  student: TournamentStudent;
  tournament: Pick<Tournament, "minutes" | "subject">;
  onConfirm: () => void;
}) {
  const [isChanging, setIsChanging] = useState(false);
  if (isChanging) {
    return (
      <PlainPage title="About the student">
        <StudentForm
          first={student}
          onSaved={() => {
            setIsChanging(false);
          }}
        />
      </PlainPage>
    );
  }
  return (
    <PlainPage title="Is this you?">
      <View className="rounded-[18px] border border-line bg-card px-4 py-3.5">
        <Text className="text-2xl leading-8 font-bold">{student.name}</Text>
        <Text className="text-lg text-soft">Grade {student.grade}</Text>
      </View>
      <Text className="text-lg leading-7">
        The {minutes}-minute clock starts right away. No calculators. You can
        skip questions and come back to them.{" "}
        {subject === "math"
          ? "You can change your answers until time is up."
          : "Once you enter an answer, you can’t change it."}
      </Text>
      <View className="gap-3">
        <Button onPress={onConfirm}>Yes, start the test</Button>
        <Button
          look="outline"
          onPress={() => {
            setIsChanging(true);
          }}
        >
          Change name or grade
        </Button>
      </View>
    </PlainPage>
  );
}
