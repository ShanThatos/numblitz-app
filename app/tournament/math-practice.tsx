import { startMathPracticeTest } from "~/api/tournaments";
import { TestScreen } from "~/components/screens/tournament/TestScreen";

/** For members, whose Tests page leads here. Opening it starts the clock. */
export default function MathPracticeScreen() {
  return (
    <TestScreen
      title="General math"
      start={startMathPracticeTest}
      parent="/tests"
    />
  );
}
