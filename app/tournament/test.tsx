import { useCallback, useState } from "react";
import { startTest, useTournaments } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { ConfirmStudent } from "~/components/screens/tournament/ConfirmStudent";
import { TestScreen } from "~/components/screens/tournament/TestScreen";
import { Loading } from "~/components/ui/Loading";
import { Redirect, useLocalSearchParams } from "expo-router";
import { View } from "react-native";

export default function TournamentTestScreen() {
  const { contest } = useLocalSearchParams<{ contest: string }>();
  const start = useCallback(() => startTest(contest), [contest]);
  const { session, loading } = useSession();
  const { data, isError, refetch } = useTournaments();
  const [isConfirmed, setIsConfirmed] = useState(false);

  const isMath =
    data?.contests.find(({ id }) => id === contest)?.subject === "math";

  if (session && !isConfirmed) {
    if (!data) {
      return (
        <View className="flex-1 bg-page">
          <Loading
            parent="/tournament"
            failed={isError}
            onRetry={() => void refetch()}
          />
        </View>
      );
    }
    const tournament = data.contests.find(({ id }) => id === contest);
    // A test that is running goes on at once, because its clock does too.
    if (data.student && tournament && !tournament.entry) {
      // After a new grade, another test may be the right one.
      if (!tournament.suits) return <Redirect href="/tournament" />;
      return (
        <ConfirmStudent
          student={data.student}
          tournament={tournament}
          onConfirm={() => {
            setIsConfirmed(true);
          }}
        />
      );
    }
  }
  if (loading) return <View className="flex-1 bg-page" />;
  return (
    <TestScreen
      title={isMath ? "General math" : "Number sense"}
      start={start}
      parent="/tournament"
    />
  );
}
