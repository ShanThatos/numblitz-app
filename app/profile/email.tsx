import { EmailSignIn } from "~/components/screens/profile/EmailSignIn";
import { AFTER_SIGN_IN } from "~/components/screens/profile/SignInChoices";
import { ACCOUNT } from "~/lib/account";
import { useLocalSearchParams } from "expo-router";

export default function EmailSignInScreen() {
  const { to } = useLocalSearchParams<{ to?: string }>();
  return (
    <EmailSignIn to={AFTER_SIGN_IN.find((page) => page === to) ?? ACCOUNT} />
  );
}
