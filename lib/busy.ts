import { useEffect, useSyncExternalStore } from "react";
import { queryClient } from "./queryClient";

const reasons = new Set<symbol>();
const listeners = new Set<() => void>();
const tellAll = () => {
  for (const listener of listeners) listener();
};

export const isAppBusy = () => reasons.size > 0 || !!queryClient.isMutating();

const listen = (listener: () => void) => {
  listeners.add(listener);
  const stop = queryClient.getMutationCache().subscribe(listener);
  return () => {
    listeners.delete(listener);
    stop();
  };
};

export const useIsAppBusy = () =>
  useSyncExternalStore(listen, isAppBusy, () => false);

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

const QUIET_SECTIONS = ["/", "/tests", "/tournament", "/progress"];
export const isQuietSection = (page: string) => QUIET_SECTIONS.includes(page);
