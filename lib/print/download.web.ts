/** Saves a PDF from `printTest` or `printKey`. The app shares it instead: see `download.ts`. */
// eslint-disable-next-line @typescript-eslint/require-await -- the app has to wait for its own
export const download = async (name: string, pdf: string) => {
  const url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers read it only after a moment.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
};
