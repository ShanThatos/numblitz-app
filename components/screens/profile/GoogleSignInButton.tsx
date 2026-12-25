import { useEffect, useState } from "react";
import { supabase } from "~/lib/clients";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { Prepare, SignInButton } from "./SignInButton";

export default function GoogleSignInButton({ prepare }: { prepare?: Prepare }) {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (Platform.OS === "web") return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  const onPress = () => {
    void (async () => {
      if (prepare && !(await prepare())) return;
      setLoading(true);
      try {
        if (Platform.OS === "web") {
          await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
              // The session provider reads the answer, on whichever page it lands.
              redirectTo: `${window.location.origin}/`,
            },
          });
          return;
        }

        const authUrl = (
          await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: "numblitz://google-auth",
            },
          })
        ).data.url;

        if (!authUrl) {
          throw new Error("Failed to get google auth URL");
        }

        const result = await WebBrowser.openAuthSessionAsync(
          authUrl,
          "numblitz://google-auth?",
          {
            showInRecents: true,
          },
        );

        if (result.type === "success") {
          const params = new URLSearchParams(result.url.split("#")[1]);
          const accessToken = params.get("access_token");
          const refreshToken = params.get("refresh_token");

          if (!accessToken || !refreshToken) {
            throw new Error("Failed to get tokens from auth URL");
          }
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (error) {
            throw error;
          }
        }
      } finally {
        setLoading(false);
      }
    })();
  };

  return (
    <SignInButton
      name="Google"
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      logo={require("~/assets/images/socials/google.png")}
      loading={loading}
      onPress={onPress}
    />
  );
}
