import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { useRouter } from "expo-router";
import { View } from "react-native";

export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <View className="flex-1 items-center justify-center gap-5 bg-page p-8">
      <Text role="heading" className="text-center text-2xl font-bold">
        We can’t find this page
      </Text>
      <Button
        onPress={() => {
          router.replace("/");
        }}
      >
        See All Tricks
      </Button>
    </View>
  );
}
