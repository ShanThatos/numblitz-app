import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSession } from "~/components/contexts/session";

import type { TutorAccess } from "~/api/tutor";

const KEY = "tutor-access";

/**
 * What this account may do with the tutor, before the server has said it again: what it said last time on
 * this device. So the page has its right shape at once. Only the server decides what really works.
 * Undefined while this device doesn't know it.
 */
export default function useKnownAccess(answered: TutorAccess | undefined) {
  const { session } = useSession();
  const user = session?.user.id;
  const [kept, setKept] = useState<{ user?: string; access: TutorAccess }>();
  if (answered && (kept?.access !== answered || kept.user !== user))
    setKept({ user, access: answered });

  useEffect(() => {
    if (!user) return;
    let isStale = false;
    void AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((saved) => {
        const [savedUser, access] = saved?.split(" ") ?? [];
        if (isStale || savedUser !== user) return;
        setKept((now) =>
          now?.user === user ? now : { user, access: access as TutorAccess },
        );
      });
    return () => {
      isStale = true;
    };
  }, [user]);
  useEffect(() => {
    if (user && answered)
      void AsyncStorage.setItem(KEY, `${user} ${answered}`).catch(
        console.error,
      );
  }, [answered, user]);

  if (answered) return answered;
  // Whoever isn't signed in can only read what the tutor is.
  if (!session) return "member";
  return kept?.user === user ? kept?.access : undefined;
}
