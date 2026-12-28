import { useSession } from "~/components/contexts/session";
import { PastProblems } from "~/components/screens/tutor/PastProblems";
import { Redirect } from "expo-router";
import { Platform } from "react-native";
import NotFoundScreen from "../+not-found";

/** For the same accounts as the tutor. */
export default function PastProblemsScreen() {
  const { session, loading } = useSession();
  if (loading) return null;
  if (Platform.OS !== "web") return <NotFoundScreen />;
  // The tutor's own page says why they can't get in.
  if (!session) return <Redirect href="/tutor" />;
  return <PastProblems nothing={<Redirect href="/tutor" />} />;
}
