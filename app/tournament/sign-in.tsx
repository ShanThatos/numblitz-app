import AppleSignInButton from "~/components/screens/profile/AppleSignInButton";
import { EmailSignIn } from "~/components/screens/profile/EmailSignIn";
import GoogleSignInButton from "~/components/screens/profile/GoogleSignInButton";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

/**
 * Signs in, and leads back to the competitions. `new` is for those who pressed Register without
 * an account: signing up comes first, and registering is a step of its own (the owner's wish).
 */
export default function TournamentSignInScreen() {
  const { new: isNew } = useLocalSearchParams<{ new?: string }>();
  return (
    <EmailSignIn
      to="/tournament"
      {...(isNew && {
        title: "First, Sign Up Your Student",
        about:
          "Create their account, or sign in if they have one. Then you can register them for competitions.",
      })}
    >
      <View className="gap-3">
        <GoogleSignInButton />
        <AppleSignInButton />
      </View>
    </EmailSignIn>
  );
}
