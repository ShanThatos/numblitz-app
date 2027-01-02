import { useQuery } from "@tanstack/react-query";
import { supabase } from "~/lib/clients";
import { isOlder } from "~/lib/versions";
import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Whether this iPhone app is too old to go on with. The database names the oldest version that still works,
 * or none: see the migration `add_oldest_app`. It is asked when the app opens and when it comes back.
 * Without an answer everyone gets in.
 */
export const useIsTooOld = () => {
  const { data: oldest } = useQuery({
    queryKey: ["oldest-app"],
    queryFn: async () => {
      const { data } = await supabase.rpc("get_oldest_app").throwOnError();
      return data[0] ?? null;
    },
    enabled: Platform.OS === "ios",
  });
  const version = Constants.expoConfig?.version;
  return (
    !!oldest &&
    !!version &&
    isOlder(version, oldest.version) &&
    // A phone that can't install the new version keeps the one it has.
    !isOlder(Platform.Version.toString(), oldest.ios)
  );
};
