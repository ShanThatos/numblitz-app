import { useSession } from "~/components/contexts/session";
import { PastProblems } from "~/components/screens/tutor/PastProblems";
import { Redirect } from "expo-router";

/** For the same accounts as the tutor. */
export default function PastProblemsScreen() {
  const { session, loading } = useSession();
  if (loading) return null;
  // The tutor's own page says why they can't get in.
  if (!session) return <Redirect href="/tutor" />;
  return <PastProblems nothing={<Redirect href="/tutor" />} />;
}
