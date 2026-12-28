import { useSession } from "~/components/contexts/session";
import { TutorScreen } from "~/components/screens/tutor/TutorScreen";
import NotFoundScreen from "../+not-found";

/**
 * Being tried out by the owner, and by nobody else: nothing links here, and the
 * server answers only the accounts in `private.tutor_setup`.
 */
export default function Tutor() {
  const { session, loading } = useSession();
  if (loading) return null;
  if (!session) return <NotFoundScreen />;
  return <TutorScreen nothing={<NotFoundScreen />} />;
}
