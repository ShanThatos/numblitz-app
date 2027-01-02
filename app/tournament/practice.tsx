import { startPracticeTest } from "~/api/tournaments";
import { TestScreen } from "~/components/screens/tournament/TestScreen";

export default function PracticeTestScreen() {
  return (
    <TestScreen
      id="practice"
      title="Number Sense"
      start={startPracticeTest}
      parent="/tests"
    />
  );
}
