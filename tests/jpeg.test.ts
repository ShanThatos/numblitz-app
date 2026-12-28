import { readFileSync } from "node:fs";
import { withoutPrivateParts } from "~/lib/jpeg";

const PHOTO = readFileSync("scripts/ios/problem.jpg");

test("a photo doesn't say where, when or with what it was taken", () => {
  expect(PHOTO.includes("Exif")).toBe(true);
  expect(PHOTO.includes("Test camera")).toBe(true);
  const clean = Buffer.from(
    withoutPrivateParts(PHOTO.toString("base64")),
    "base64",
  );
  expect(clean.includes("Exif")).toBe(false);
  expect(clean.includes("Test camera")).toBe(false);
  // The picture itself is the same, to the last byte.
  const picture = PHOTO.subarray(PHOTO.indexOf(Buffer.from([0xff, 0xdb])));
  expect(clean.subarray(-picture.length).equals(picture)).toBe(true);
  // Doing it again changes nothing.
  expect(withoutPrivateParts(clean.toString("base64"))).toBe(
    clean.toString("base64"),
  );
});

test("refuses what isn't a JPEG", () => {
  expect(() => withoutPrivateParts("QUJD")).toThrow("not a JPEG");
});
