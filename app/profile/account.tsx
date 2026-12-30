import { AccountScreen } from "~/components/screens/profile/AccountScreen";
import { Redirect } from "expo-router";
import { Platform } from "react-native";

/** The account page of the app. The website has it among the sections. */
export default function AccountPage() {
  if (Platform.OS === "web") return <Redirect href="/profile" />;
  return <AccountScreen />;
}
