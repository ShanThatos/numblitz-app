import * as z from "zod/mini";
import { reportError } from "./reportError";

const places = ({ issues }: z.core.$ZodError) =>
  issues
    .map(({ code, path }) => `${path.map(String).join(".")} (${code})`)
    .join(", ");

/**
 * What our own server sent is used even when it isn't as expected, because a
 * test must not stop for a detail. The report has no values: they can be a child's.
 */
export const check = <S extends z.core.$ZodType>(
  schema: S,
  value: unknown,
  from: string,
): z.output<S> => {
  const { error } = z.safeParse(schema, value);
  if (error)
    reportError(new Error(`Unexpected from ${from}: ${places(error)}`));
  return value as z.output<S>;
};

/** Null for what an older version stored differently, or what someone changed. */
export const readJson = <S extends z.core.$ZodType>(
  schema: S,
  text: string | null,
): z.output<S> | null => {
  if (!text) return null;
  try {
    return z.safeParse(schema, JSON.parse(text)).data ?? null;
  } catch {
    return null;
  }
};
