import fs from "fs";
import path from "path";
import * as zlib from "zlib";

// Git once converted line endings inside these files and corrupted every one,
// which broke builds from a fresh clone. Checksums inside each file catch that.

// Newer than the installed Node types.
const { crc32 } = zlib as unknown as { crc32: (data: Buffer) => number };

const ROOT = path.join(__dirname, "..");

// Unused by the app, and still damaged: the originals are not in git.
const KNOWN_DAMAGED = "assets/fonts/nunito/";

const listFiles = (dir: string, extension: string): string[] =>
  fs
    .readdirSync(path.join(ROOT, dir), { recursive: true, encoding: "utf8" })
    .map((file) => path.posix.join(dir, file.split(path.sep).join("/")))
    .filter(
      (file) => file.endsWith(extension) && !file.startsWith(KNOWN_DAMAGED),
    );

const checkPng = (data: Buffer) => {
  expect(data.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  let offset = 8;
  while (offset < data.length) {
    const end = offset + 8 + data.readUInt32BE(offset);
    expect(crc32(data.subarray(offset + 4, end))).toBe(data.readUInt32BE(end));
    offset = end + 4;
  }
};

const checkTtf = (data: Buffer) => {
  const tableCount = data.readUInt16BE(4);
  for (let i = 0; i < tableCount; i++) {
    const entry = 12 + 16 * i;
    const tag = data.toString("latin1", entry, entry + 4);
    const start = data.readUInt32BE(entry + 8);
    const length = data.readUInt32BE(entry + 12);
    expect(start + length).toBeLessThanOrEqual(data.length);

    const table = Buffer.alloc(Math.ceil(length / 4) * 4);
    data.copy(table, 0, start, start + length);
    // The font format leaves this field out of the "head" checksum.
    if (tag === "head") table.writeUInt32BE(0, 8);

    let sum = 0;
    for (let j = 0; j < table.length; j += 4) {
      sum = (sum + table.readUInt32BE(j)) >>> 0;
    }
    expect({ tag, sum }).toEqual({ tag, sum: data.readUInt32BE(entry + 4) });
  }
};

test.each(listFiles("assets/images", ".png"))("%s is intact", (file) => {
  checkPng(fs.readFileSync(path.join(ROOT, file)));
});

test.each(listFiles("assets/fonts", ".ttf"))("%s is intact", (file) => {
  checkTtf(fs.readFileSync(path.join(ROOT, file)));
});
