import { getPaperTopics } from "~/api/paperTopics";
import {
  filesOf,
  getPrint,
  getPrintFile,
  PrintFile,
  savePrintFiles,
} from "~/api/prints";
import { drawFile } from "./draw";
import { unzip, zip } from "./zip";

/** The server and the database refuse larger ones. Those are drawn again each time. */
const MOST_STORED = 400_000;

type Files = Partial<Record<PrintFile, string>>;

const storeFiles = async (id: string, files: Files) => {
  const zipped = await Promise.all(
    Object.entries(files).map(
      async ([file, pdf]) => [file, await zip(pdf)] as const,
    ),
  );
  const stored = zipped.filter(([, pdf]) => pdf.length <= MOST_STORED);
  if (stored.length) await savePrintFiles(id, Object.fromEntries(stored));
};

/** Draws all files and stores them, so that later downloads are the same. */
export const makeFiles = async (id: string) => {
  const print = await getPrint(id);
  const topics =
    print.subject === "worksheet"
      ? await getPaperTopics(print.topics.map(({ name }) => name))
      : [];
  const files: Files = {};
  for (const file of filesOf(print))
    files[file] = await drawFile(file, print, topics);
  // Nobody has to wait for this. If it fails, the next download stores them.
  storeFiles(id, files).catch(console.warn);
  return files;
};

/** The stored file. It is drawn again only if it is missing, such as after its solutions were corrected. */
export const getFile = async (id: string, file: PrintFile) => {
  const stored = await getPrintFile(id, file);
  const pdf =
    (stored && (await unzip(stored).catch(() => null))) ??
    (await makeFiles(id))[file];
  if (!pdf) throw new Error(`there is no file ${file}`);
  return pdf;
};
