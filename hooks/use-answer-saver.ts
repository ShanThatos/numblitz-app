import { useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Refusal, retryDelay } from "~/lib/requests";
import { AnswerChanges } from "~/lib/tournament/paper";

import type { saveTest } from "~/api/tournaments";

const LONGEST_WAIT_MS = 5000;
const OVER = 409;

export interface LastAnswers {
  entry: string;
  changes: AnswerChanges;
  /** Spent on each question. */
  seconds: number[];
}

/**
 * Sends one request at a time, with everything that hasn't arrived yet, until it
 * has, so an older answer never arrives last.
 */
export default function useAnswerSaver(
  saveAnswers: typeof saveTest,
  onOverElsewhere: (last: LastAnswers) => void,
) {
  const unsaved = useRef<AnswerChanges>({});
  const seconds = useRef<number[]>([]);
  const isSaving = useRef(false);
  const isOpen = useRef(true);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  const { mutate } = useMutation({
    mutationFn: async (entry: string) => {
      while (Object.keys(unsaved.current).length) {
        const sent = unsaved.current;
        await saveAnswers(entry, sent, seconds.current);
        unsaved.current = Object.fromEntries(
          Object.entries(unsaved.current).filter(
            ([index, answer]) => sent[Number(index)] !== answer,
          ),
        );
      }
      isSaving.current = false;
    },
    retry: (_failures, error) => !(error instanceof Refusal),
    retryDelay: (failures) => Math.min(retryDelay(failures), LONGEST_WAIT_MS),
    onError: (error, entry) => {
      isSaving.current = false;
      if (error instanceof Refusal && error.status === OVER && isOpen.current)
        onOverElsewhere({
          entry,
          changes: unsaved.current,
          seconds: seconds.current,
        });
    },
  });

  return {
    save: (entry: string, changes: AnswerChanges, soFar: number[]) => {
      unsaved.current = { ...unsaved.current, ...changes };
      seconds.current = soFar;
      if (isSaving.current) return;
      isSaving.current = true;
      mutate(entry);
    },
    unsaved: () => unsaved.current,
  };
}
