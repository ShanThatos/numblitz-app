import { useSession } from "~/components/contexts/session";
import { TutorScreen } from "~/components/screens/tutor/TutorScreen";

/**
 * The server decides who gets what: the tutor for members, the page that asks a parent, or the one that
 * says what it is. In an iPhone app that sells nothing, only members find their way here.
 */
export default function Tutor() {
  const { loading } = useSession();
  if (loading) return null;
  return <TutorScreen />;
}
