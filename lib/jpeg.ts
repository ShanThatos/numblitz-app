/** Exif and XMP, then Photoshop: where, when and with what a photo was taken. */
const PRIVATE_PARTS = [0xe1, 0xed];
const START_OF_PICTURE = 0xda;

/**
 * A JPEG in base64 without what a camera or an iPhone writes beside the picture.
 * iOS adds such a part even to a picture that it has just drawn. The picture and
 * its color profile stay as they are, but it has to be upright already.
 */
export const withoutPrivateParts = (base64: string) => {
  const bytes = atob(base64);
  if (!bytes.startsWith("\xff\xd8")) throw new Error("not a JPEG");
  const kept = [bytes.slice(0, 2)];
  let at = 2;
  while (bytes.charCodeAt(at) === 0xff) {
    const kind = bytes.charCodeAt(at + 1);
    if (kind === START_OF_PICTURE) break;
    const end =
      at + 2 + bytes.charCodeAt(at + 2) * 256 + bytes.charCodeAt(at + 3);
    if (!PRIVATE_PARTS.includes(kind)) kept.push(bytes.slice(at, end));
    at = end;
  }
  return btoa(kept.join("") + bytes.slice(at));
};
