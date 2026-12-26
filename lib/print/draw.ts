import { PrintedTest, PrintFile } from "~/api/prints";

/** Only the page for tests to print needs the font for paper, so others don't load it. */
export const drawFile = async (file: PrintFile, test: PrintedTest) => {
  const { printAll, printKey, printTest } = await import("./test");
  return { test: printTest, key: printKey, all: printAll }[file](test);
};
