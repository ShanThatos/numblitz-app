import { useProfile } from "~/api/profile";
import { useProgress } from "~/api/progress";
import { useTricks } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { AccountSettings } from "~/components/screens/profile/AccountSettings";
import { ScoreList } from "~/components/screens/profile/ScoreList";
import { SignInChoices } from "~/components/screens/profile/SignInChoices";
import { ProgressView } from "~/components/screens/progress/ProgressView";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useStatusBar from "~/hooks/use-status-bar";
import { ChevronLeft, User } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SignIn = () => (
  <View className="gap-4 rounded-[18px] bg-pale p-5">
    <View className="gap-1">
      <Text
        role="heading"
        aria-level={2}
        className="text-center text-xl leading-7 font-bold"
      >
        Sign up your student
      </Text>
      <Text className="text-center leading-[22px]">
        For parents and teachers. An account keeps the scores on every device.
      </Text>
    </View>
    <SignInChoices />
    <PrivacyLink className="self-center" />
  </View>
);

const Person = () => {
  const { data: profile } = useProfile();
  // Older versions of the app could save a blank one.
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
