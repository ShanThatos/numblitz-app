import { useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useParentsYes } from "~/api/parent";
import { useProfile } from "~/api/profile";
import { ACCOUNT } from "~/lib/account";
import { usePathname, useRouter } from "expo-router";

const KEY = "student-not-now";
/** The name and grade are asked for here, never in the middle of something else. */
const ASKS_ON = ["/", "/tests", "/tournament", "/progress", ACCOUNT];
/**
 * What stays open while a parent hasn't said yes. The two tests are here because an older account may be
 * in the middle of one, and the server decides who can start one.
 */
const OPEN = [
  "/parent",
  "/parent/ask",
  "/parent/allow",
  "/privacy",
  "/terms",
  "/support",
  "/tournament/mail-stop",
  "/tournament/permission",
  "/tutor/permission",
  "/tournament/test",
  "/custom-quiz/take",
];

/** So that this device doesn't ask for the name and grade again by itself. */
export const dontAskForStudent = (user: string) =>
  AsyncStorage.setItem(KEY, user);

/**
 * Leads whoever is signed in to a parent's yes, from every page, with no way past it but signing out (the
 * owner's wish, December 29, 2026). Then it asks once for the student's name and grade.
 */
export function AskForStudent() {
  const router = useRouter();
  const path = usePathname();
  const { data: profile } = useProfile();
  const { data: yes } = useParentsYes();
  const asked = useRef("");
  const user = profile?.data.id;

  const mustAsk = !!yes && yes.state !== "agreed" && !OPEN.includes(path);
  const isOlder = yes?.waits === false;
  useEffect(() => {
    if (!mustAsk || !user) return;
    // An older account has something to delete, so its settings open after it was asked once.
    const isSettings = path === "/profile" || path.startsWith("/profile/");
    if (isOlder && isSettings && asked.current === user) return;
    asked.current = user;
    router.push("/parent/ask");
  }, [isOlder, mustAsk, path, router, user]);

  const needsStudent =
    yes?.state === "agreed" && profile?.data.grade === null ? user : undefined;
  const askedStudent = useRef("");
  const isHere = ASKS_ON.includes(path);
  useEffect(() => {
    if (!needsStudent || !isHere || askedStudent.current === needsStudent)
      return;
    let isStale = false;
    void AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((notNow) => {
        if (isStale) return;
        askedStudent.current = needsStudent;
        if (notNow !== needsStudent) router.push("/parent/ask");
      });
    return () => {
      isStale = true;
    };
  }, [isHere, router, needsStudent]);
  return null;
}
