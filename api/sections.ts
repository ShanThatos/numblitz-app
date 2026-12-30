import { useSession } from "~/components/contexts/session";
import useKnownAccess from "~/hooks/use-known-access";
import { Platform } from "react-native";
import { useMaySell } from "./membership";
import { useTutor } from "./tutor";

const isWeb = Platform.OS === "web";

/**
 * Everyone finds the tutor on the website. An iPhone app that can't sell the membership shows only
 * members what is for them.
 */
export const useHasTutor = () => {
  const { session } = useSession();
  const { data: tutor } = useTutor(undefined, { enabled: !isWeb && !!session });
  // The iPhone's bar starts all pages again when it gets another tab, so it shouldn't wait for the server.
  const access = useKnownAccess(tutor?.access);
  const maySell = useMaySell();
  return isWeb || maySell || (!!access && access !== "member");
};
