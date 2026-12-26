import { PracticeTests } from "~/api/progress";
import { TestCard } from "~/components/screens/tournament/TestCard";
import { Button } from "~/components/ui/Button";
import { Href, useRouter } from "expo-router";

type PracticeTestProps = Omit<PracticeTests, "tests" | "older"> & {
  title: string;
  page: Href;
};

/** Starts a new test, made like the ones in competitions. */
export function PracticeTest({
  title,
  page,
  questions,
  minutes,
  running,
}: PracticeTestProps) {
  const router = useRouter();
  return (
    <TestCard
      title={title}
      note={
        running
          ? "The clock is running"
          : `${questions.toString()} questions, ${minutes.toString()} minutes`
      }
    >
      <Button
        small
        onPress={() => {
          router.push(page);
        }}
      >
        {running ? "Continue" : "Start"}
      </Button>
    </TestCard>
  );
}
