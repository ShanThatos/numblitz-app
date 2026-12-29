import { useParentsYes } from "~/api/parent";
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

/** From the settings. After the first sign-in, app/parent/ask.tsx asks the same. */
export default function StudentScreen() {
  const goBack = useGoBack("/profile");
  const { session, loading } = useSession();
  const { data, isError, refetch } = useProfile();
  const { data: yes } = useParentsYes();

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
  // The law lets us save them only after a parent's yes.
  if (yes?.waits) return <Redirect href="/parent/ask" />;
  const { id, full_name: name, grade } = data.data;
  return (
    <PlainPage
      title={grade === null ? "About Your Student" : "Edit Name and Grade"}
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
          Not Now
        </Button>
      )}
      <PrivacyLink />
    </PlainPage>
  );
}
