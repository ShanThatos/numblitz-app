import { useSession } from "~/components/contexts/session";
import { TutorNote } from "~/components/screens/tutor/TutorNote";
import { Redirect } from "expo-router";
import { Platform } from "react-native";
import NotFoundScreen from "../+not-found";

export default function TutorNoteScreen() {
  const { session, loading } = useSession();
  if (Platform.OS !== "web") return <NotFoundScreen />;
  if (loading) return null;
  return session ? <TutorNote /> : <Redirect href="/tutor" />;
}
