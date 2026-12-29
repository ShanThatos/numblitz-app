import { useSession } from "~/components/contexts/session";
import { Platform } from "react-native";
import { useMembership } from "./membership";
import { TrickSummary } from "./tricks";

type Topic = Pick<TrickSummary, "for_members">;

/**
 * Tells whether a topic's practice and quizzes are locked for this person. The
 * server decides what they really get. Until it is known whether they are a
 * member, nothing looks locked. iPhones have no lock, because the app can't
 * sell the membership yet.
 */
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
