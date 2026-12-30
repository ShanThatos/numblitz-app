import * as prints from "~/api/prints";
import { getFile, makeFiles } from "~/lib/print/files";
import sample from "~/lib/print/samples/middle.json";
import { printAll, printKey, printTest } from "~/lib/print/test";
import { unzip, zip } from "~/lib/print/zip";
import * as web from "~/lib/print/zip.web";

jest.mock("~/lib/clients", () => ({ supabase: {} }));
jest.mock("~/api/prints", () => ({
  ...jest.requireActual<typeof prints>("~/api/prints"),
  getPrint: jest.fn(),
  getPrintFile: jest.fn(),
  savePrintFiles: jest.fn(),
}));
// Jest can't load code later, as the page does.
const mockPrint = { test: printTest, key: printKey, all: printAll };
jest.mock("~/lib/print/draw", () => ({
  drawFile: (file: keyof typeof mockPrint, test: prints.PrintedTest) =>
    Promise.resolve(mockPrint[file](test)),
}));

const { getPrint, getPrintFile, savePrintFiles } = jest.mocked(prints);
const stored: Partial<Record<string, string>> = {};
/** Files are stored after the page has them, which takes longer on a busy computer. */
const until = async (isDone: () => boolean) => {
  for (let i = 0; i < 80 && !isDone(); i++)
    await new Promise((resolve) => setTimeout(resolve, 50));
  expect(isDone()).toBe(true);
};
const areStored = () => !!(stored.test && stored.key && stored.all);

beforeEach(() => {
  for (const file of Object.keys(stored)) stored[file] = undefined;
  jest.clearAllMocks();
  getPrint.mockResolvedValue(sample as unknown as prints.PrintedTest);
  getPrintFile.mockImplementation((_, file) =>
    Promise.resolve(stored[file] ?? null),
  );
  savePrintFiles.mockImplementation((_, files) => {
    for (const [file, pdf] of Object.entries(files)) stored[file] ??= pdf;
    return Promise.resolve({});
  });
});

test("zips a PDF and gives back the same one", async () => {
  const zipped = await zip("%PDF-1.7 ".repeat(20_000));
  expect(zipped).toMatch(/^H4sI/);
  expect(zipped.length).toBeLessThan(5000);
  expect(await unzip(zipped)).toBe("%PDF-1.7 ".repeat(20_000));
});

test("the app and the website open each other's files", async () => {
  // With a letter that takes two bytes.
  const pdf = "%PDF-1.7 é".repeat(20_000);
  expect(await web.unzip(await zip(pdf))).toBe(pdf);
  expect(await unzip(await web.zip(pdf))).toBe(pdf);
});

test("draws the files once, and then gives the stored ones", async () => {
  const files = await makeFiles("a");
  await until(areStored);
  for (const file of ["test", "key", "all"] as const) {
    expect(await getFile("a", file)).toBe(files[file]);
    // The server and the database refuse more.
    expect(stored[file]?.length).toBeLessThan(400_000);
  }
  expect(getPrint).toHaveBeenCalledTimes(1);
});

test("draws and stores a file again when it is missing or broken", async () => {
  const { key } = await makeFiles("a");
  await until(areStored);
  stored.key = undefined;
  expect(await getFile("a", "key")).toBe(key);
  await until(areStored);
  stored.all = "H4sIbroken";
  expect(await getFile("a", "all")).toMatch(/^%PDF/);
});

test("still gives the file when it can't be stored", async () => {
  jest.spyOn(console, "warn").mockImplementation();
  savePrintFiles.mockRejectedValue(new Error("offline"));
  expect(await getFile("a", "test")).toMatch(/^%PDF/);
  await until(() => savePrintFiles.mock.calls.length > 0);
});
