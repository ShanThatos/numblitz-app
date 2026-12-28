import { useQuery } from "@tanstack/react-query";
import { useUser } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { Platform } from "react-native";

/** The names of the sections that this account has and others don't. Nearly always none. */
export const useMySections = () => {
  const user = useUser()?.id;
  const { data } = useQuery({
    queryKey: ["my-sections", user],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_sections");
      if (error) throw error;
      return data;
    },
    // Not in the iPhone app, which Apple reviews with all that it has.
    enabled: !!user && Platform.OS === "web",
    staleTime: Infinity,
  });
  return data ?? [];
};
