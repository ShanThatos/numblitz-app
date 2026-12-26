import { useProfile } from "~/api/profile";
import { useSession } from "~/components/contexts/session";
import { dontAskForStudent } from "~/components/screens/student/AskForStudent";
import { StudentForm } from "~/components/screens/student/StudentForm";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import { Redirect } from "expo-router";
import { View } from "react-native";

/** Opens by itself after the first sign-in, and later from the settings. */
export default function StudentScreen() {
  const goBack = useGoBack("/profile");
  const { session, loading } = useSession();
  const { data, isError, refetch } = useProfile();

  if (!session && !loading) return <Redirect href="/profile" />;
  if (!data) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          parent="/profile"
          failed={isError}
          onRetry={() => void refetch()}
        />
      </View>
    );
  }
  const { id, full_name: name, grade } = data.data;
  return (
    <PlainPage
      title={grade === null ? "About your student" : "Edit name and grade"}
      parent="/profile"
    >
      <Text className="text-lg leading-7">
        {grade === null &&
          "For parents and teachers: one student per account. "}
        We use the grade to pick the right tricks and tests.
      </Text>
      <StudentForm
        first={{ name: name?.trim() ?? "", grade: grade ?? undefined }}
        onSaved={goBack}
      />
      {grade === null && (
        <Button
          look="outline"
          onPress={() => {
            void dontAskForStudent(id).catch(console.error);
            goBack();
          }}
        >
          Not now
        </Button>
      )}
      <PrivacyLink />
    </PlainPage>
  );
}
