import { useSession } from "~/components/contexts/session";
import { TutorScreen } from "~/components/screens/tutor/TutorScreen";

export default function Tutor() {
  const { loading } = useSession();
  if (loading) return null;
  return <TutorScreen />;
}
