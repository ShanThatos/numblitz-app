import { useSession } from "~/components/contexts/session";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { IconButton } from "~/components/ui/IconButton";
import { StepsPlaceholder } from "~/components/ui/Placeholders";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";
import { AccountSettings, useAccountLoading } from "./AccountSettings";
import { SignInChoices } from "./SignInChoices";

const SignIn = () => (
  <View className="gap-4 rounded-[18px] bg-pale p-5">
    <View className="gap-1">
      <Text
        role="heading"
        aria-level={2}
        className="text-center font-bold text-xl leading-7"
      >
        Sign Up or Sign In
      </Text>
      <Text className="text-center leading-[22px]">
        New here? A parent’s permission comes next.
      </Text>
    </View>
    <SignInChoices />
    <PrivacyLink className="self-center" />
  </View>
);

export function AccountScreen() {
  const router = useRouter();
  const { session } = useSession();
  const isLoading = useAccountLoading();
  const goBack = useGoBack("/");
  return (
    <SectionPage
      narrow
      title="Account"
      hasAccountButton={false}
      before={
        <IconButton
          icon={ChevronLeft}
          label="Back"
          className="-ml-2"
          onPress={goBack}
        />
      }
    >
      <View className="gap-7">
        {isLoading ? (
          <StepsPlaceholder />
        ) : (
          <>
            {!session && <SignIn />}
            <AccountSettings
              onDeleted={() => {
                router.dismissTo("/");
              }}
            />
          </>
        )}
      </View>
    </SectionPage>
  );
}
