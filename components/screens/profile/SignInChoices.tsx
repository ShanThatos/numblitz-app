import { Text } from "~/components/ui/Text";
import { Link } from "expo-router";
import { View } from "react-native";
import AppleSignInButton from "./AppleSignInButton";
import GoogleSignInButton from "./GoogleSignInButton";

/** The same email address opens the same account, whichever one people choose. */
export const SignInChoices = ({
  to = "/profile",
}: {
  /** Where the email code leads back to. */
  to?: "/profile" | "/teachers";
}) => (
  <View className="mx-auto w-full max-w-[340px] gap-3">
    <GoogleSignInButton />
    <AppleSignInButton />
    <Link
      href={{ pathname: "/profile/email", params: { to } }}
      className="self-center py-2"
    >
      <Text className="underline font-semibold">Use an email code instead</Text>
    </Link>
  </View>
);
