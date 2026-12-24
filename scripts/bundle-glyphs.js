// Copies the outlines of the characters that `lib/latex` draws out of KaTeX's
// fonts (MIT license) into lib/latex/glyphs.json. Run it after adding one below:
//
//   npm install --no-save katex opentype.js && node scripts/bundle-glyphs.js
const fs = require("node:fs");
const path = require("node:path");
const { parse } = require("opentype.js");

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const FONTS = {
  main: [
    "Main-Regular",
    `${LETTERS}0123456789+−=<>()[],.:;?!/'’%$&-–×÷·⋅…⋯→←⇒≈≤≥±°∘√π✓`,
  ],
  italic: ["Math-Italic", `${LETTERS}π`],
  size1: ["Size1-Regular", "()√"],
  size2: ["Size2-Regular", "()√"],
  size3: ["Size3-Regular", "()√"],
  size4: ["Size4-Regular", "()√"],
};

const fonts = path.join(path.dirname(require.resolve("katex")), "fonts");
const result = {};
for (const [name, [file, characters]] of Object.entries(FONTS)) {
  const data = fs.readFileSync(path.join(fonts, `KaTeX_${file}.ttf`));
  const font = parse(new Uint8Array(data).buffer);
  result[name] = {};
  for (const character of new Set(characters)) {
    const glyph = font.charToGlyph(character);
    if (!glyph.index) {
      console.log(`KaTeX_${file} has no ${character}`);
      continue;
    }
    const round = Math.round;
    // Numbers are thousandths of the font size, and y points up.
    const outline = glyph.path.commands
      .map(({ type, x1, y1, x2, y2, x, y }) =>
        type === "Z"
          ? "Z"
          : type +
            [x1, y1, x2, y2, x, y]
              .filter((n) => n !== undefined)
              .map(round)
              .join(" "),
      )
      .join("");
    const { y1, y2 } = glyph.getBoundingBox();
    result[name][character] = [
      round(glyph.advanceWidth),
      round(y2),
      round(-y1),
      outline,
    ];
  }
}
const target = path.join(__dirname, "../lib/latex/glyphs.json");
fs.writeFileSync(target, `${JSON.stringify(result, null, 1)}\n`);
console.log(`${target}: ${(fs.statSync(target).size / 1024).toFixed(0)} KB`);
