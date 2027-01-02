import { useUser } from "~/components/contexts/session";
import * as z from "zod/mini";
import { ask } from "./tournaments";
import { TrickSummary } from "./tricks";
import { useQueryFocusRefetch } from "./utils";

const PracticeTests = z.object({
  questions: z.number(),
  minutes: z.number(),
  running: z.boolean(),
  tests: z.array(
    z.object({ entry: z.string(), started_at: z.string(), score: z.number() }),
  ),
  older: z.array(z.object({ taken_at: z.string(), score: z.number() })),
});
export type PracticeTests = z.infer<typeof PracticeTests>;

const PastTest = z.object({
  entry: z.string(),
  opens_at: z.string(),
  score: z.number(),
});

const MemberProgress = z.object({
  member: z.literal(true),
  name: z.string(),
  to_fix: z.array(z.object({ trick: z.string() })),
  tests: z.array(PastTest),
  math_tests: z.array(PastTest),
  practice: PracticeTests,
  math_practice: z.nullable(PracticeTests),
});
export type MemberProgress = z.infer<typeof MemberProgress>;

const Progress = z.discriminatedUnion("member", [
  MemberProgress,
  z.object({
    member: z.literal(false),
    needs_student: z.optional(z.boolean()),
  }),
]);

export const useProgress = ({ enabled = true } = {}) => {
  const user = useUser()?.id;
  return useQueryFocusRefetch({
    queryKey: ["progress", user],
    queryFn: () => ask("/progress", Progress),
    enabled: enabled && !!user,
  });
};

export const tricksToFix = (
  { to_fix: toFix }: Pick<MemberProgress, "to_fix">,
  tricks: TrickSummary[],
) =>
  toFix.flatMap(
    ({ trick: name }) => tricks.find((trick) => trick.name === name) ?? [],
  );
