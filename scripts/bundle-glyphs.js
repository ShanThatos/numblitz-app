// Copies the outlines of the characters that `lib/latex` draws into
// lib/latex/glyphs.json. Letters, digits and most signs come from the app's own
// font, Lexend. Tall brackets, roots and a few signs that Lexend lacks come from
// Fira Math (copyright 2018-2020 Xiangdong Zeng). Both have the SIL Open Font
// License, https://openfontlicense.org. Run it after adding a character below:
//
//   curl -LO https://mirrors.ctan.org/fonts/firamath/FiraMath-Regular.otf
//   npm install --no-save opentype.js
//   node scripts/bundle-glyphs.js FiraMath-Regular.otf
const fs = require("node:fs");
const path = require("node:path");
const { parse } = require("opentype.js");

const LEXEND = {
  400: "Lexend_400Regular",
  500: "Lexend_500Medium",
  600: "Lexend_600SemiBold",
  700: "Lexend_700Bold",
};
const CHARACTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+−=<>()[],.:;?!/'’%$&-–×÷·…≈≤≥±°π";
// Lexend's are narrower than TeX's, so they get some space on both sides.
const WIDER = "+−=<>×÷≈≤≥±";
const SPACE = 70;
const SIGNS = "√⋅⋯→←⇒∘";
// Fira Math's names for its larger versions of ( ) and √.
const TALL = { size1: 1, size2: 2, size3: 4, size4: 6 };
const TALL_SIGNS = { "(": "uni0028", ")": "uni0029", "√": "uni221A" };

const load = (file) => parse(new Uint8Array(fs.readFileSync(file)).buffer);

/** Numbers are thousandths of the font size, and y points up. */
const outline = (glyph, space = 0) => {
  const { y1, y2 } = glyph.getBoundingBox();
  const commands = glyph.path.commands.map(({ type, x1, y1, x2, y2, x, y }) => {
    const points = [
      [x1, y1],
      [x2, y2],
      [x, y],
    ].filter(([value]) => value !== undefined);
    const numbers = points.flatMap(([a, b]) => [a + space, b]).map(Math.round);
    return type + numbers.join(" ");
  });
  return [
    Math.round(glyph.advanceWidth + 2 * space),
    Math.round(y2),
    Math.round(-y1),
    commands.join(""),
  ];
};

const glyphNamed = (font, name) => {
  for (let index = 0; index < font.glyphs.length; index++) {
    const glyph = font.glyphs.get(index);
    if (glyph.name === name) return glyph;
  }
  throw new Error(`Fira Math has no ${name}`);
};

const glyphFor = (font, character) => {
  const glyph = font.charToGlyph(character);
  if (!glyph.index) throw new Error(`the font has no ${character}`);
  return glyph;
};

const result = {};
for (const [weight, file] of Object.entries(LEXEND)) {
  const font = load(path.join(__dirname, `../assets/fonts/lexend/${file}.ttf`));
  result[weight] = Object.fromEntries(
    Array.from(CHARACTERS, (character) => [
      character,
      outline(glyphFor(font, character), WIDER.includes(character) ? SPACE : 0),
    ]),
  );
}
const fira = load(process.argv[2]);
result.signs = Object.fromEntries(
  Array.from(SIGNS, (sign) => [sign, outline(glyphFor(fira, sign))]),
);
for (const [size, number] of Object.entries(TALL)) {
  result[size] = Object.fromEntries(
    Object.entries(TALL_SIGNS).map(([sign, name]) => [
      sign,
      outline(glyphNamed(fira, `${name}.size${number}`)),
    ]),
  );
}

const target = path.join(__dirname, "../lib/latex/glyphs.json");
fs.writeFileSync(target, `${JSON.stringify(result, null, 1)}\n`);
console.log(`${target}: ${(fs.statSync(target).size / 1024).toFixed(0)} KB`);
