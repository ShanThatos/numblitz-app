import { useSyncExternalStore } from "react";

const neverChanges = () => () => undefined;

export default function useIsDrawn() {
  return useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
}
