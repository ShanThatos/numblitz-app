import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useProgress } from "~/api/progress";
import { useSession } from "~/components/contexts/session";
import { savePractice } from "~/lib/quiz/pendingScore";

/** Practice has no end, so this many right answers count as one. */
const DONE_AT = 5;

/** A practice that counts takes the topic off a member's list of topics they missed lately. */
export default function usePracticeDone(
  trick: { id: number; name: string } | null | undefined,
) {
  const queryClient = useQueryClient();
  const userId = useSession().session?.user.id;
  const [hasStarted, setHasStarted] = useState(false);
  const { data: progress } = useProgress({ enabled: hasStarted });
  const isSaved = useRef(false);
  const [offListAt, setOffListAt] = useState<number>();
  const [solved, setSolved] = useState(0);

  const onSolved = (solved: number) => {
    setHasStarted(true);
    setSolved(solved);
    if (solved < DONE_AT || isSaved.current) return;
    if (!trick || !userId || !progress?.member) return;
    // Saving takes it off the list, so this has to be known before.
    const wasOnList = progress.to_fix.some((x) => x.trick === trick.name);
    isSaved.current = true;
    savePractice(userId, trick.id)
      .then(() => {
        if (wasOnList) setOffListAt(solved);
        return queryClient.invalidateQueries({ queryKey: ["progress"] });
      })
      .catch((error: unknown) => {
        // The next right answer tries again.
        isSaved.current = false;
        console.error(error);
      });
  };
  return { onSolved, isOffList: offListAt === solved && solved > 0 };
}
