/** Saves a PDF from `printTest` or `printKey`. Only browsers can do this. */
export const download = (name: string, pdf: string) => {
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
