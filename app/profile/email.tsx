import { EmailSignIn } from "~/components/screens/profile/EmailSignIn";
import { useLocalSearchParams } from "expo-router";

export default function EmailSignInScreen() {
  const { to } = useLocalSearchParams<{ to?: string }>();
  return <EmailSignIn to={to === "/teachers" ? to : "/profile"} />;
}
