import { startPracticeTest } from "~/api/tournaments";
import { TestScreen } from "~/components/screens/tournament/TestScreen";

/** For members, whose progress page leads here. Opening it starts the clock. */
export default function PracticeTestScreen() {
  return (
    <TestScreen
      title="Practice test"
      start={startPracticeTest}
      parent="/profile"
    />
  );
}
