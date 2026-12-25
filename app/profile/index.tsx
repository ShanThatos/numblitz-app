import { useProfile } from "~/api/profile";
import { useProgress } from "~/api/progress";
import { useTricks } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { AccountSettings } from "~/components/screens/profile/AccountSettings";
import AppleSignInButton from "~/components/screens/profile/AppleSignInButton";
import GoogleSignInButton from "~/components/screens/profile/GoogleSignInButton";
import { ScoreList } from "~/components/screens/profile/ScoreList";
import { ProgressView } from "~/components/screens/progress/ProgressView";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useStatusBar from "~/hooks/use-status-bar";
import { Image } from "expo-image";
import { ChevronLeft, User } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SignIn = () => (
  <View className="gap-4 rounded-[18px] bg-pale p-5">
    <Text className="text-center text-lg leading-6 font-semibold">
      Sign in to keep your scores and see which tricks are done.
    </Text>
    <View className="mx-auto w-full max-w-[340px] gap-3">
      <GoogleSignInButton />
      <AppleSignInButton />
    </View>
    <PrivacyLink className="self-center" />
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

const ScoresPage = ({ onBack }: { onBack: () => void }) => {
  useStatusBar("page");
  const insets = useSafeAreaInsets();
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
          <IconButton icon={ChevronLeft} label="Back" onPress={onBack} />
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
        <AccountSettings onDeleted={onBack} />
      </View>
    </ScrollView>
  );
};

/** Members get their progress. For everyone else there are only the scores. */
export default function ProfileScreen() {
  const goBack = useGoBack("/");
  const { session } = useSession();
  const { data: progress, isError } = useProgress();
  const { data: tricks, isError: tricksFailed } = useTricks();

  // Without an answer, the scores still work.
  if (session && !isError && !tricksFailed && (!progress || !tricks)) {
    return (
      <View className="flex-1 bg-page">
        <Loading />
      </View>
    );
  }
  return session && progress?.member && tricks ? (
    <ProgressView progress={progress} tricks={tricks} onBack={goBack} />
  ) : (
    <ScoresPage onBack={goBack} />
  );
}
