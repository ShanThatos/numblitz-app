import { useTournaments } from "~/api/tournaments";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { useRouter } from "expo-router";
import { View } from "react-native";

/** Practice tests and competitions need a parent's yes, which is a step of its own. */
export const RegisterStudent = () => {
  const router = useRouter();
  const { data } = useTournaments();
  if (!data?.open || data.student) return null;
  return (
    <View className="gap-3">
      <Text className="leading-6">
        One more step: register the student for practice tests and competitions.
      </Text>
      <Button
        onPress={() => {
          router.push("/tournament/join");
        }}
      >
        Register the student
      </Button>
    </View>
  );
};
