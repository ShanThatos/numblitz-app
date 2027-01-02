import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { NewPrint, PrintSummary, useMakePrint } from "~/api/prints";
import { makeFiles } from "~/lib/print/files";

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

export const useNewPrint = () => {
  const { mutateAsync: ask } = useMakePrint();
  const [marked, setMarked] = useState<PrintSummary>();
  const { mutate, isPending, error, variables } = useMutation({
    onMutate: (print: NewPrint) => {
      setMarked(draftOf(print));
    },
    // Asked for twice, there would be two of them.
    retry: false,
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
    asked: variables,
    marked,
    unmark: () => {
      setMarked(undefined);
    },
  };
};

export type NewPrintState = ReturnType<typeof useNewPrint>;
