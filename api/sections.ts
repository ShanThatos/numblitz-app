import { useQuery } from "@tanstack/react-query";
import { useSession } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { Platform } from "react-native";
import { useMaySell } from "./membership";
import { useTutor } from "./tutor";

const isWeb = Platform.OS === "web";

/** The names of the sections that aren't there for everyone, such as the tutor before it opens. */
export const useMySections = () => {
  const { session, loading } = useSession();
  const user = session?.user.id;
  const { data } = useQuery({
    queryKey: ["my-sections", user],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_sections");
      if (error) throw error;
      return data;
    },
    enabled: !loading && isWeb,
    staleTime: Infinity,
  });
  // An iPhone app that can't sell the membership shows only members what is for them.
  const { data: tutor } = useTutor(undefined, { enabled: !isWeb && !!user });
  const maySell = useMaySell();
  if (isWeb) return data ?? [];
  const isShown = tutor && (tutor.access !== "member" || maySell);
  return user && isShown ? ["tutor"] : [];
};
