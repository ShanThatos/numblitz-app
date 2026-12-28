import { useSession } from "~/components/contexts/session";
import { TutorScreen } from "~/components/screens/tutor/TutorScreen";
import NotFoundScreen from "../+not-found";

/**
 * For members. The server decides who gets what: the tutor, the page that asks a parent, or the one that
 * says what it is. While `private.tutor_setup` says that it isn't open, it answers only the accounts
 * named there. In the iPhone app only members find their way here.
 */
export default function Tutor() {
  const { loading } = useSession();
  if (loading) return null;
  return <TutorScreen nothing={<NotFoundScreen />} />;
}
