import { useEffect, useRef } from "react";
import { useParentsYes } from "~/api/parent";
import { useProfile } from "~/api/profile";
import { ACCOUNT } from "~/lib/account";
import { usePathname, useRouter } from "expo-router";

const ASKS_ON = ["/", "/tests", "/tournament", "/progress", ACCOUNT];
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
    askedStudent.current = needsStudent;
    router.push("/parent/ask");
  }, [isHere, router, needsStudent]);
  return null;
}
