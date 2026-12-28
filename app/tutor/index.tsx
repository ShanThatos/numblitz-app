import { useSession } from "~/components/contexts/session";
import { TutorScreen } from "~/components/screens/tutor/TutorScreen";
import { Platform } from "react-native";
import NotFoundScreen from "../+not-found";

/**
 * For members, on the website. The server decides who gets what: the tutor, the page that asks a parent,
 * or the one that says what it is. While `private.tutor_setup` says that it isn't open, it answers only
 * the accounts named there. The iPhone app has no tutor yet, because Apple reviews what is new in it.
 */
export default function Tutor() {
  const { loading } = useSession();
  if (Platform.OS !== "web") return <NotFoundScreen />;
  if (loading) return null;
  return <TutorScreen nothing={<NotFoundScreen />} />;
}
