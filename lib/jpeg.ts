const PRIVATE_PARTS = [0xe1, 0xed];
const START_OF_PICTURE = 0xda;

/** iOS writes where and when into a picture even when it has just drawn it. */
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
