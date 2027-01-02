import { useQuery } from "@tanstack/react-query";
import { supabase } from "~/lib/clients";
import { isOlder } from "~/lib/versions";
import Constants from "expo-constants";
import { Platform } from "react-native";

export type NeededUpdate = { for: "app" } | { for: "ios"; version: string };

export const useNeededUpdate = (): NeededUpdate | null => {
  const { data: oldest } = useQuery({
    queryKey: ["oldest-app"],
    queryFn: async () => {
      const { data } = await supabase.rpc("get_oldest_app").throwOnError();
      return data[0] ?? null;
    },
    enabled: Platform.OS === "ios",
  });
  const version = Constants.expoConfig?.version;
  if (!oldest || !version || !isOlder(version, oldest.version)) return null;
  return isOlder(Platform.Version.toString(), oldest.ios)
    ? { for: "ios", version: oldest.ios }
    : { for: "app" };
};
