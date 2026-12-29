import AppleSignInButton from "~/components/screens/profile/AppleSignInButton";
import { EmailSignIn } from "~/components/screens/profile/EmailSignIn";
import GoogleSignInButton from "~/components/screens/profile/GoogleSignInButton";
import { View } from "react-native";

/** Signs in, and leads back to the competitions. */
export default function TournamentSignInScreen() {
  return (
    <EmailSignIn to="/tournament">
      <View className="gap-3">
        <GoogleSignInButton />
        <AppleSignInButton />
      </View>
    </EmailSignIn>
  );
}
