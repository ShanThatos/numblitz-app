import { useCallback } from "react";
import { startTest } from "~/api/tournaments";
import { TestScreen } from "~/components/screens/tournament/TestScreen";
import { useLocalSearchParams } from "expo-router";

export default function TournamentTestScreen() {
  const { contest } = useLocalSearchParams<{ contest: string }>();
  const start = useCallback(() => startTest(contest), [contest]);
  return <TestScreen title="Competition" start={start} parent="/tournament" />;
}
