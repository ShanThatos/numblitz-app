import { useSession } from "~/components/contexts/session";
import { TutorScreen } from "~/components/screens/tutor/TutorScreen";
import { Platform } from "react-native";
import NotFoundScreen from "../+not-found";

/**
 * On the website. The server decides who gets what: the tutor for members, the page that asks a parent, or
 * the one that says what it is. The iPhone app has no tutor yet, because Apple reviews what is new in it.
 */
export default function Tutor() {
  const { loading } = useSession();
  if (Platform.OS !== "web") return <NotFoundScreen />;
  if (loading) return null;
  return <TutorScreen />;
}
