import { Href, useNavigation, useRouter } from "expo-router";

export default function useGoBack(parent: Href) {
  const navigation = useNavigation();
  const router = useRouter();
  return () => {
    if (navigation.canGoBack()) navigation.goBack();
    else router.replace(parent);
  };
}
