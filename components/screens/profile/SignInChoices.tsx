import { Text } from "~/components/ui/Text";
import { Link } from "expo-router";
import { View } from "react-native";
import AppleSignInButton from "./AppleSignInButton";
import GoogleSignInButton from "./GoogleSignInButton";

/** The pages that an email code can lead back to. */
export const AFTER_SIGN_IN = ["/profile", "/teachers", "/membership"] as const;
export type AfterSignIn = (typeof AFTER_SIGN_IN)[number];

/** The same email address opens the same account, whichever one people choose. */
export const SignInChoices = ({
  to = "/profile",
}: {
  /** Where the email code leads back to. */
  to?: AfterSignIn;
}) => (
  <View className="mx-auto w-full max-w-[340px] gap-3">
    <GoogleSignInButton />
    <AppleSignInButton />
    <View className="self-center py-2">
      <Link href={{ pathname: "/profile/email", params: { to } }}>
        <Text className="underline font-semibold">
          Use an email code instead
        </Text>
      </Link>
    </View>
  </View>
);
