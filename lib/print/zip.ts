/** Makes a PDF about six times smaller to store, as base64. Browsers from before 2023 can't. */
export const zip = async (text: string) => {
  const zipped = new Blob([text])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(zipped).arrayBuffer());
  // One by one, because a call can't take this many arguments at once.
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
};

export const unzip = async (zipped: string) => {
  const bytes = Uint8Array.from(atob(zipped), (char) => char.charCodeAt(0));
  const text = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return await new Response(text).text();
};
