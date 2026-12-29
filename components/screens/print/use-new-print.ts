import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { NewPrint, PrintSummary, useMakePrint } from "~/api/prints";
import { makeFiles } from "~/lib/print/files";

/** How it stands in the list until the server has made it. It has no id yet. */
const draftOf = (print: NewPrint): PrintSummary => ({
  id: "",
  created_at: new Date().toISOString(),
  ...("topics" in print
    ? {
        subject: "worksheet",
        level: null,
        topics: print.topics,
        shuffled: print.shuffled,
        length: print.topics.reduce((sum, { count }) => sum + count, 0),
      }
    : { subject: print.subject, level: print.level }),
});

/**
 * Makes a test or quiz. It never opens by itself (the owner's wish): it is marked in the list
 * until someone opens one of its files, makes another or leaves the page.
 */
export const useNewPrint = () => {
  const { mutateAsync: ask } = useMakePrint();
  const [marked, setMarked] = useState<PrintSummary>();
  const { mutate, isPending, error, variables } = useMutation({
    onMutate: (print: NewPrint) => {
      setMarked(draftOf(print));
    },
    mutationFn: async (print: NewPrint) => {
      const made = await ask(print);
      setMarked(made);
      // It's saved already, so if this fails its buttons draw the files again.
      await makeFiles(made.id).catch(console.warn);
    },
    onError: () => {
      setMarked(undefined);
    },
  });
  return {
    make: mutate,
    isMaking: isPending,
    error,
    /** What was asked for last. */
    asked: variables,
    marked,
    unmark: () => {
      setMarked(undefined);
    },
  };
};

export type NewPrintState = ReturnType<typeof useNewPrint>;
