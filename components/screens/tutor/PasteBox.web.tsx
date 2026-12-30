import { ComponentProps, useEffect, useEffectEvent } from "react";
import { onPastedPhoto } from "~/lib/photo.web";

import type { PasteBox as NativePasteBox } from "./PasteBox";

/** The website takes a picture wherever on the page it is pasted. */
export function PasteBox({
  onPhoto,
  children,
}: ComponentProps<typeof NativePasteBox>) {
  const take = useEffectEvent(onPhoto);
  useEffect(
    () =>
      onPastedPhoto((photo) => {
        take(photo);
      }),
    [],
  );
  return children;
}
