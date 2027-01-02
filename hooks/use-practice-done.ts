import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useProgress } from "~/api/progress";
import { useSession } from "~/components/contexts/session";
import { savePractice } from "~/lib/quiz/pendingScore";

const DONE_AT = 5;

export default function usePracticeDone(
  trick: { id: number; name: string } | null | undefined,
) {
  const queryClient = useQueryClient();
  const userId = useSession().session?.user.id;
  const [hasStarted, setHasStarted] = useState(false);
  const { data: progress } = useProgress({ enabled: hasStarted });
  const [offListAt, setOffListAt] = useState<number>();
  const [solved, setSolved] = useState(0);
  const save = useMutation({
    mutationFn: ({ user, id }: { user: string; id: number }) =>
      savePractice(user, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["progress"] }),
    onError: console.error,
  });

  const onSolved = (solved: number) => {
    setHasStarted(true);
    setSolved(solved);
    if (solved < DONE_AT || save.isPending || save.isSuccess) return;
    if (!trick || !userId || !progress?.member) return;
    const wasOnList = progress.to_fix.some((x) => x.trick === trick.name);
    save.mutate(
      { user: userId, id: trick.id },
      {
        onSuccess: () => {
          if (wasOnList) setOffListAt(solved);
        },
      },
    );
  };
  return { onSolved, isOffList: offListAt === solved && solved > 0 };
}
