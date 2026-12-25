import { useState } from "react";
import { Student, useSaveStudent } from "~/api/profile";
import { messageFor } from "~/api/tournaments";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { StudentFields } from "./StudentFields";

/** Students above grade 8 can practice, but there is no test for them. */
const HIGHEST_GRADE = 12;

/** Asks who uses the account, and saves it. */
export function StudentForm({
  first,
  onSaved,
}: {
  /** What is known so far. */
  first: { name: string; grade?: number };
  onSaved: (student: Student) => void;
}) {
  const [name, setName] = useState(first.name);
  const [grade, setGrade] = useState(first.grade);
  const [missing, setMissing] = useState("");
  const save = useSaveStudent();

  const send = () => {
    if (!name.trim() || !grade) {
      setMissing(name.trim() ? "Pick a grade." : "Add the student’s name.");
      return;
    }
    save.mutate({ name: name.trim(), grade }, { onSuccess: onSaved });
  };
  return (
    <>
      <StudentFields
        name={name}
        grade={grade}
        highestGrade={HIGHEST_GRADE}
        onChangeName={(name) => {
          setName(name);
          setMissing("");
        }}
        onChangeGrade={(grade) => {
          setGrade(grade);
          setMissing("");
        }}
      />
      <Problem>{missing || (save.error ? messageFor(save.error) : "")}</Problem>
      <Button loading={save.isPending} onPress={send}>
        Save
      </Button>
    </>
  );
}
