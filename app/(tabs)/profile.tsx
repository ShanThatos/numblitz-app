import { useSession } from "~/components/contexts/session";
import { AccountSettings } from "~/components/screens/profile/AccountSettings";
import { SignInChoices } from "~/components/screens/profile/SignInChoices";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { IconButton } from "~/components/ui/IconButton";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { SmallPrint } from "~/components/ui/SmallPrint";
import { Text } from "~/components/ui/Text";
import { useNavigation, useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";

const SignIn = () => (
  <View className="gap-4 rounded-[18px] bg-pale p-5">
    <View className="gap-1">
      <Text
        role="heading"
        aria-level={2}
        className="text-center text-xl leading-7 font-bold"
      >
        Sign up your student,{"\n"}or sign in
      </Text>
      <Text className="text-center leading-[22px]">
        For parents and teachers. See your student’s scores on any device.
      </Text>
    </View>
    <SignInChoices />
    <PrivacyLink className="self-center" />
  </View>
);

/** Who the account is for, and its settings. Scores are under Progress. */
export default function AccountScreen() {
  const router = useRouter();
  const { session, loading } = useSession();
  // Such as the results of a quiz, which lead here to keep the score.
  const cameFrom = useNavigation().getParent();
  return (
    <SectionPage
      narrow
      title="Account"
      hasAccountButton={false}
      before={
        cameFrom?.canGoBack() && (
          <IconButton
            icon={ChevronLeft}
            label="Back"
            className="-ml-2"
            onPress={() => {
              cameFrom.goBack();
            }}
          />
        )
      }
    >
      <View className="gap-7">
        {!session && !loading && <SignIn />}
        <AccountSettings
          onDeleted={() => {
            router.dismissTo("/");
          }}
        />
        <SmallPrint hasPrivacy={false} className="items-center" />
      </View>
    </SectionPage>
  );
}
