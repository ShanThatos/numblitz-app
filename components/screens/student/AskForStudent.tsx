import { useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useProfile } from "~/api/profile";
import { usePathname, useRouter } from "expo-router";

const KEY = "student-not-now";
/** Never in the middle of something else. */
const ASKS_ON = ["/", "/tests", "/tournament", "/progress", "/profile"];

/** So that this device doesn't ask again by itself. */
export const dontAskForStudent = (user: string) =>
  AsyncStorage.setItem(KEY, user);

/** Asks for the student right after the first sign-in, or whenever an account has none. */
export function AskForStudent() {
  const router = useRouter();
  const isHere = ASKS_ON.includes(usePathname());
  const { data: profile } = useProfile();
  const asked = useRef("");
  const user = profile?.data.grade === null ? profile.data.id : undefined;

  useEffect(() => {
    if (!user || !isHere || asked.current === user) return;
    let isStale = false;
    void AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((notNow) => {
        if (isStale) return;
        asked.current = user;
        if (notNow !== user) router.push("/profile/student");
      });
    return () => {
      isStale = true;
    };
  }, [isHere, router, user]);
  return null;
}
