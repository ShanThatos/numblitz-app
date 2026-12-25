import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { queryClient, supabase } from "~/lib/clients";
import { handOverDeviceScores } from "~/lib/quiz/deviceScores";
import { saveKeptScore } from "~/lib/quiz/pendingScore";
import { refreshBestScores } from "~/lib/quiz/refreshBestScores";
import { Platform } from "react-native";

import type { Session } from "@supabase/supabase-js";

interface SessionContextType {
  session: Session | null;
  loading: boolean;
  error: Error | null;
}

const SessionContext = createContext<SessionContextType>({
  session: null,
  loading: true,
  error: null,
});

export function useSession() {
  return useContext(SessionContext);
}

export function useUser() {
  const { session } = useSession();
  return session?.user;
}

/** On the website, app/+html.tsx takes it from the address after signing in. */
const takeSessionFromAddress = () => {
  if (Platform.OS !== "web") return null;
  const holder = window as { sessionFromAddress?: string };
  const params = new URLSearchParams(holder.sessionFromAddress);
  delete holder.sessionFromAddress;
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  return accessToken && refreshToken
    ? { access_token: accessToken, refresh_token: refreshToken }
    : null;
};

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    void (async () => {
      const sessionFromAddress = takeSessionFromAddress();
      if (sessionFromAddress) {
        const { error } = await supabase.auth.setSession(sessionFromAddress);
        if (error) console.error(error);
      }
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();
      if (error) setError(error);
      else setSession(session);
      setLoading(false);
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    // From here on only the account's scores count, also after signing out.
    void handOverDeviceScores()
      .then(() => {
        queryClient.removeQueries({ queryKey: ["best-scores", ""] });
        return refreshBestScores(queryClient);
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    void saveKeptScore(userId)
      .then(() => refreshBestScores(queryClient))
      .catch((error: unknown) => {
        console.error(error);
      });
  }, [userId]);

  return (
    <SessionContext.Provider value={{ session, loading, error }}>
      {children}
    </SessionContext.Provider>
  );
};
