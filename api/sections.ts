import { useQuery } from "@tanstack/react-query";
import { useSession } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { Platform } from "react-native";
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
  // The iPhone app can't say how to become a member, so it shows only members what is for them.
  const { data: tutor } = useTutor(undefined, { enabled: !isWeb && !!user });
  if (isWeb) return data ?? [];
  return user && tutor && tutor.access !== "member" ? ["tutor"] : [];
};
