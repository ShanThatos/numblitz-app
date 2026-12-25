import { useState } from "react";
import { isCanceled, saveAppleName } from "~/lib/apple";
import { supabase } from "~/lib/clients";
import * as AppleAuthentication from "expo-apple-authentication";
import { Platform } from "react-native";
import { Prepare, SignInButton } from "./SignInButton";

export default function AppleSignInButton({ prepare }: { prepare?: Prepare }) {
  const [loading, setLoading] = useState(false);

  if (Platform.OS !== "ios") {
    return null;
  }

  const onPress = () => {
    void (async () => {
      if (prepare && !(await prepare())) return;
      setLoading(true);
      try {
        const credential = await AppleAuthentication.signInAsync({
          requestedScopes: [
            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
            AppleAuthentication.AppleAuthenticationScope.EMAIL,
          ],
        });

        if (credential.identityToken) {
          const {
            error,
            data: { user },
          } = await supabase.auth.signInWithIdToken({
            provider: "apple",
            token: credential.identityToken,
          });
          if (error) throw error;
          if (user) await saveAppleName(user, credential.fullName);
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
      loading={loading}
      onPress={onPress}
    />
  );
}
