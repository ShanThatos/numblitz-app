import { Text } from "~/components/ui/Text";
import { ACCOUNT } from "~/lib/account";
import { signInFor } from "~/lib/signIn";
import { Link } from "expo-router";
import { View } from "react-native";
import AppleSignInButton from "./AppleSignInButton";
import GoogleSignInButton from "./GoogleSignInButton";

export const SignInChoices = ({ to = ACCOUNT }: { to?: string }) => (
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
