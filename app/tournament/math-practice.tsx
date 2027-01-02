import { startMathPracticeTest } from "~/api/tournaments";
import { TestScreen } from "~/components/screens/tournament/TestScreen";

export default function MathPracticeScreen() {
  return (
    <TestScreen
      id="math-practice"
      title="General Math"
      start={startMathPracticeTest}
      parent="/tests"
    />
  );
}
