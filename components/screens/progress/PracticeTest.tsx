import { MemberProgress } from "~/api/progress";
import { TestCard } from "~/components/screens/tournament/TestCard";
import { Button } from "~/components/ui/Button";
import { useRouter } from "expo-router";

type PracticeTestProps = Pick<
  MemberProgress["practice"],
  "questions" | "minutes" | "running"
>;

/** Starts a new test, made like the ones in competitions. */
export function PracticeTest({
  questions,
  minutes,
  running,
}: PracticeTestProps) {
  const router = useRouter();
  return (
    <TestCard
      title="Practice test"
      note={
        running
          ? "The clock is running"
          : `${questions.toString()} questions, ${minutes.toString()} minutes`
      }
    >
      <Button
        small
        onPress={() => {
          router.push("/tournament/practice");
        }}
      >
        {running ? "Go on" : "Start"}
      </Button>
    </TestCard>
  );
}
