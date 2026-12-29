import { useSession } from "~/components/contexts/session";
import { ScoreList } from "~/components/screens/profile/ScoreList";
import { PlainPage } from "~/components/ui/PlainPage";
import { Redirect } from "expo-router";

/** All quizzes that were taken. The progress page has only the latest. */
export default function PastQuizzesScreen() {
  const { session, loading } = useSession();
  if (loading) return null;
  if (!session) return <Redirect href="/progress" />;
  return (
    <PlainPage title="Quizzes" parent="/progress">
      <ScoreList />
    </PlainPage>
  );
}
