import { Redirect } from "expo-router";

/** Nobody registers for competitions any more (the owner's wish, December 29, 2026). For older links. */
export default function TournamentJoinScreen() {
  return <Redirect href="/parent/ask" />;
}
