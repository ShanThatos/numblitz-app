import { useQuery } from "@tanstack/react-query";
import { useSession } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { Platform } from "react-native";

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
    // Not in the iPhone app, which Apple reviews with all that it has.
    enabled: !loading && Platform.OS === "web",
    staleTime: Infinity,
  });
  return data ?? [];
};
