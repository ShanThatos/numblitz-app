import { startMathPracticeTest } from "~/api/tournaments";
import { TestScreen } from "~/components/screens/tournament/TestScreen";

export default function MathPracticeScreen() {
  return (
    <TestScreen
      title="General Math"
      start={startMathPracticeTest}
      parent="/tests"
    />
  );
}
