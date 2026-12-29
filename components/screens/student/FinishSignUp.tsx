import { useParentsYes } from "~/api/parent";
import { useTournaments } from "~/api/tournaments";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { useRouter } from "expo-router";
import { View } from "react-native";

/** For a member whose parent hasn't said yes, or who has no name and grade yet. Tests need both. */
export const FinishSignUp = () => {
  const router = useRouter();
  const { data } = useTournaments();
  const { data: yes } = useParentsYes();
  if (!data || !yes || data.student) return null;
  return (
    <View className="gap-3">
      <Text className="leading-6">
        {yes.state === "agreed"
          ? "One more step: tell us the student’s name and grade."
          : "One more step: tests and the tutor need a parent’s permission."}
      </Text>
      <Button
        onPress={() => {
          router.push("/parent/ask");
        }}
      >
        Finish Signing Up
      </Button>
    </View>
  );
};
