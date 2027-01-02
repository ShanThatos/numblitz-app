import { useSession } from "~/components/contexts/session";
import { Platform } from "react-native";
import { useMembership } from "./membership";
import { TrickSummary } from "./tricks";

type Topic = Pick<TrickSummary, "for_members">;

export const useIsLocked = (topics: (Topic | null | undefined)[]) => {
  const { session, loading } = useSession();
  const canLock =
    Platform.OS === "web" && topics.some((topic) => topic?.for_members);
  const { data } = useMembership({ enabled: canLock && !!session });
  const isOutside =
    canLock &&
    !loading &&
    (!session || (!!data && !data.free_until && !data.payment?.paid_until));
  return (topic: Topic) => isOutside && topic.for_members;
};
