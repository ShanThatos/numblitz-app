import { Text } from "~/components/ui/Text";
import { ACCOUNT } from "~/lib/account";
import { signInFor } from "~/lib/signIn";
import { Link } from "expo-router";
import { View } from "react-native";
import AppleSignInButton from "./AppleSignInButton";
import GoogleSignInButton from "./GoogleSignInButton";

/** The same email address opens the same account, whichever one people choose. */
export const SignInChoices = ({
  to = ACCOUNT,
}: {
  /** Where the email code leads back to. */
  to?: string;
}) => (
  <View className="mx-auto w-full gap-3 sm:max-w-[340px]">
    <GoogleSignInButton />
    <AppleSignInButton />
    <View className="self-center py-2">
      <Link href={signInFor(to)}>
        <Text className="underline font-semibold">Continue with Email</Text>
      </Link>
    </View>
  </View>
);
