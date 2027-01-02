import { useEffect, useSyncExternalStore } from "react";
import { queryClient } from "./queryClient";

const reasons = new Set<symbol>();
const listeners = new Set<() => void>();
const tellAll = () => {
  for (const listener of listeners) listener();
};

/**
 * Whether someone is in the middle of something that nothing may interrupt, such as a quiz, a test, text
 * they typed or anything being saved (the owner's wish, January 2, 2027). Ask this before restarting the
 * app, covering it, or anything else that nobody asked for.
 */
export const isAppBusy = () => reasons.size > 0 || !!queryClient.isMutating();

const listen = (listener: () => void) => {
  listeners.add(listener);
  const stop = queryClient.getMutationCache().subscribe(listener);
  return () => {
    listeners.delete(listener);
    stop();
  };
};

/** The same, and draws again when it changes. */
export const useIsAppBusy = () =>
  useSyncExternalStore(listen, isAppBusy, () => false);

/**
 * Says that nobody may be interrupted while this is on the screen, or only while `isBusy`. Boxes to type in
 * and everything that is being saved say it by themselves.
 */
export const useBusy = (isBusy = true) => {
  useEffect(() => {
    if (!isBusy) return;
    const reason = Symbol();
    reasons.add(reason);
    tellAll();
    return () => {
      reasons.delete(reason);
      tellAll();
    };
  }, [isBusy]);
};

/** The sections that only show things, where the app may start again. */
const QUIET_SECTIONS = ["/", "/tests", "/tournament", "/progress"];
export const isQuietSection = (page: string) => QUIET_SECTIONS.includes(page);
