import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { queryClient, supabase } from "~/lib/clients";
import { saveKeptScore } from "~/lib/quiz/pendingScore";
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

/** On the website, Google sends people back with their session in the address. */
const readSessionFromAddress = async () => {
  if (Platform.OS !== "web") return;
  const params = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  if (!accessToken || !refreshToken) return;
  // The address must not keep the session, not even in the browser's history.
  window.history.replaceState(
    window.history.state,
    "",
    window.location.pathname + window.location.search,
  );
  const { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) console.error(error);
};

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    void (async () => {
      await readSessionFromAddress();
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
    void saveKeptScore(userId)
      .then(() => queryClient.invalidateQueries({ queryKey: ["best-scores"] }))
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
