/** The script in `lib/site/errorScript.ts` hears it. */
export const reportError = (error: unknown) => {
  if (typeof window.reportError === "function") window.reportError(error);
  else console.error(error);
};
