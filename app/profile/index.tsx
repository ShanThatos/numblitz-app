import { useProfile } from "~/api/profile";
import { useSession } from "~/components/contexts/session";
import AppleSignInButton from "~/components/screens/profile/AppleSignInButton";
import { DeleteAccount } from "~/components/screens/profile/DeleteAccount";
import GoogleSignInButton from "~/components/screens/profile/GoogleSignInButton";
import { ScoreList } from "~/components/screens/profile/ScoreList";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useStatusBar from "~/hooks/use-status-bar";
import { supabase } from "~/lib/clients";
import { ColorMode, useColorMode } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Image } from "expo-image";
import { ChevronLeft, User } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MODES: [ColorMode, string][] = [
  ["system", "Like my device"],
  ["light", "Light"],
  ["dark", "Dark"],
];

const Colors = () => {
  const { mode, setMode } = useColorMode();
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Colors
      </Text>
      <View
        role="radiogroup"
        aria-label="Colors"
        className="flex-row gap-1 rounded-2xl border border-line bg-card p-1"
      >
        {MODES.map(([value, name]) => (
          <Pressable
            key={value}
            role="radio"
            aria-checked={mode === value}
            onPress={() => {
              setMode(value);
            }}
            className={cn(
              "h-11 items-center justify-center rounded-xl px-2 active:opacity-70",
              value === "system" ? "flex-[1.5]" : "flex-1",
              mode === value && "bg-strong",
            )}
          >
            <Text
              className={cn(
                "text-[15px] font-semibold",
                mode === value && "text-onstrong",
              )}
            >
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const SignIn = () => (
  <View className="gap-4 rounded-[18px] bg-pale p-5">
    <Text className="text-center text-lg leading-6 font-semibold">
      Sign in to keep your scores and see which tricks are done.
    </Text>
    <View className="mx-auto w-full max-w-[340px] gap-3">
      <GoogleSignInButton />
      <AppleSignInButton />
    </View>
  </View>
);

const Person = () => {
  const { data: profile } = useProfile();
  // Older versions of the app saved a picture of the person's initials, made by
  // a website that was sent their name. The circle below shows the initial.
  const savedPicture = profile?.data.avatar_url;
  const picture = savedPicture?.startsWith("https://ui-avatars.com/")
    ? null
    : savedPicture;
  // Apple gives no name to someone who connected before, and older versions of
  // the app saved that as a blank one.
  const name = profile?.data.full_name?.trim() ?? "";
  const hasName = name.length > 0;
  return (
    <View className="flex-row items-center gap-3.5">
      <View className="h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-coral">
        {hasName ? (
          <Text className="text-2xl text-ink font-bold">
            {name.charAt(0).toUpperCase()}
          </Text>
        ) : (
          profile && <User size={32} color="#121014" />
        )}
        {!!picture && (
          <Image
            source={{ uri: picture }}
            style={{ position: "absolute", width: 64, height: 64 }}
          />
        )}
      </View>
      <Text className="flex-1 text-2xl leading-8 font-bold">
        {hasName ? name : profile && "You're signed in"}
      </Text>
    </View>
  );
};

export default function ProfileScreen() {
  useStatusBar("page");
  const insets = useSafeAreaInsets();
  const goBack = useGoBack("/");
  const { session, loading } = useSession();

  return (
    <ScrollView className="flex-1 bg-page" style={{ marginTop: insets.top }}>
      <View
        className="mx-auto w-full max-w-[640px] gap-7 px-4"
        style={{
          paddingTop: 8,
          paddingBottom: insets.bottom + 28,
        }}
      >
        <View className="-mb-3 -ml-2 flex-row items-center gap-1">
          <IconButton icon={ChevronLeft} label="Back" onPress={goBack} />
          <Text
            role="heading"
            aria-level={1}
            className="text-[25px] leading-8 tracking-tight font-bold"
          >
            My scores
          </Text>
        </View>
        {session ? (
          <>
            <Person />
            <ScoreList />
          </>
        ) : (
          !loading && <SignIn />
        )}
        <Colors />
        {session && (
          <View className="gap-3">
            <Button look="outline" onPress={() => void supabase.auth.signOut()}>
              Sign out
            </Button>
            <DeleteAccount onDeleted={goBack} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}
