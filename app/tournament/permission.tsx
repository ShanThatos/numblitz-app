import { Redirect } from "expo-router";

/** The second email to parents about competitions led here until December 30, 2026. */
export default function OldPermissionScreen() {
  return <Redirect href="/parent" />;
}
