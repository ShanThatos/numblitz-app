import {
  getPrint,
  getPrintFile,
  PrintFile,
  savePrintFiles,
} from "~/api/prints";
import { drawFile } from "./draw";
import { unzip, zip } from "./zip";

const storeFiles = async (id: string, files: Record<PrintFile, string>) => {
  const [test, key, all] = await Promise.all(
    [files.test, files.key, files.all].map(zip),
  );
  await savePrintFiles(id, { test, key, all });
};

/** Draws all three files and stores them, so that later downloads are the same. */
export const makeFiles = async (id: string) => {
  const print = await getPrint(id);
  const files = {
    test: await drawFile("test", print),
    key: await drawFile("key", print),
    all: await drawFile("all", print),
  };
  // Nobody has to wait for this. If it fails, the next download stores them.
  storeFiles(id, files).catch(console.warn);
  return files;
};

/** The stored file. It is drawn again only if it is missing, such as after its solutions were corrected. */
export const getFile = async (id: string, file: PrintFile) => {
  const stored = await getPrintFile(id, file);
  const pdf = stored && (await unzip(stored).catch(() => null));
  return pdf ?? (await makeFiles(id))[file];
};
