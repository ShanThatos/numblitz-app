import { ComponentProps, useEffect, useEffectEvent } from "react";
import { onPastedPhoto } from "~/lib/photo.web";

import type { PasteBox as NativePasteBox } from "./PasteBox";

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
