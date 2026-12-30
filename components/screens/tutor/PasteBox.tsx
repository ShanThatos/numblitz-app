import { ReactNode } from "react";
import { openPhoto, Photo } from "~/lib/photo";
import { NativePasteBox } from "~/modules/paste";

/** Gives each picture that is pasted into the text box inside it. */
export function PasteBox({
  onPhoto,
  children,
}: {
  onPhoto: (photo: Promise<Photo>) => void;
  children: ReactNode;
}) {
  return (
    <NativePasteBox
      onPicture={({ nativeEvent: { uri } }) => {
        onPhoto(uri ? openPhoto(uri) : Promise.reject(new Error("no picture")));
      }}
    >
      {children}
    </NativePasteBox>
  );
}
