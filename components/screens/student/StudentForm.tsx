import { useState } from "react";
import { Student, useSaveStudent } from "~/api/profile";
import { messageFor } from "~/api/tournaments";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { StudentFields } from "./StudentFields";

/** Asks who uses the account, and saves it. */
export function StudentForm({
  first,
  isAdult,
  onSaved,
}: {
  /** What is known so far. */
  first: { name: string; grade?: number };
  /** Who uses the account alone. */
  isAdult?: boolean;
  onSaved: (student: Student) => void;
}) {
  const [name, setName] = useState(first.name);
  const [grade, setGrade] = useState(first.grade);
  const [missing, setMissing] = useState<"name" | "grade">();
  const save = useSaveStudent();

  const send = () => {
    if (!name.trim() || !grade) {
      setMissing(name.trim() ? "grade" : "name");
      return;
    }
    save.mutate({ name: name.trim(), grade }, { onSuccess: onSaved });
  };
  return (
    <>
      <StudentFields
        label={isAdult ? "Your Name" : undefined}
        name={name}
        grade={grade}
        missing={missing}
        onChangeName={(name) => {
          setName(name);
          setMissing(undefined);
        }}
        onChangeGrade={(grade) => {
          setGrade(grade);
          setMissing(undefined);
        }}
      />
      <Problem>{save.error ? messageFor(save.error) : ""}</Problem>
      <Button loading={save.isPending} onPress={send}>
        Save
      </Button>
    </>
  );
}
