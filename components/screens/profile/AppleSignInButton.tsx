import { useState } from "react";
import { isCanceled } from "~/lib/apple";
import { supabase } from "~/lib/clients";
import * as AppleAuthentication from "expo-apple-authentication";
import { Platform } from "react-native";
import { SignInButton } from "./SignInButton";

export default function AppleSignInButton() {
  const [loading, setLoading] = useState(false);

  if (Platform.OS !== "ios") {
    return null;
  }

  const onPress = () => {
    void (async () => {
      setLoading(true);
      try {
        const credential = await AppleAuthentication.signInAsync({
          requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
        });

        if (credential.identityToken) {
          const { error } = await supabase.auth.signInWithIdToken({
            provider: "apple",
            token: credential.identityToken,
          });
          if (error) throw error;
        } else {
          throw new Error("No identityToken.");
        }
      } catch (e) {
        if (!isCanceled(e)) console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  };

  return (
    <SignInButton
      name="Apple"
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      logo={require("~/assets/images/socials/apple.png")}
      isPlainLogo
      loading={loading}
      onPress={onPress}
    />
  );
}
