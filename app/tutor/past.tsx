import { useSession } from "~/components/contexts/session";
import { PastProblems } from "~/components/screens/tutor/PastProblems";
import NotFoundScreen from "../+not-found";

/** For the same accounts as the tutor. */
export default function PastProblemsScreen() {
  const { session, loading } = useSession();
  if (loading) return null;
  if (!session) return <NotFoundScreen />;
  return <PastProblems nothing={<NotFoundScreen />} />;
}
