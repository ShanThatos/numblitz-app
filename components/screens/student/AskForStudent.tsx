import { useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useParentsYes } from "~/api/parent";
import { useProfile } from "~/api/profile";
import { usePathname, useRouter } from "expo-router";

const KEY = "student-not-now";
/** Never in the middle of something else. */
const ASKS_ON = ["/", "/tests", "/tournament", "/progress", "/profile"];

/** So that this device doesn't ask again by itself. */
export const dontAskForStudent = (user: string) =>
  AsyncStorage.setItem(KEY, user);

/** Asks for a parent's yes right after the first sign-in, and then for the student's name and grade. */
export function AskForStudent() {
  const router = useRouter();
  const isHere = ASKS_ON.includes(usePathname());
  const { data: profile } = useProfile();
  const asked = useRef("");
  const { data: yes } = useParentsYes();
  const hasStudent = profile?.data.grade !== null;
  const needsMore = !!yes && !(yes.state === "agreed" && hasStudent);
  const user = needsMore ? profile?.data.id : undefined;

  useEffect(() => {
    if (!user || !isHere || asked.current === user) return;
    let isStale = false;
    void AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((notNow) => {
        if (isStale) return;
        asked.current = user;
        if (notNow !== user) router.push("/parent/ask");
      });
    return () => {
      isStale = true;
    };
  }, [isHere, router, user]);
  return null;
}
