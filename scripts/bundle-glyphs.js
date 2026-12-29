// Copies the outlines of the characters that `lib/latex` draws. All fonts have
// the SIL Open Font License, https://openfontlicense.org.
//
// - lib/latex/glyphs.json, for the screen: the app's own font, Lexend, with tall
//   brackets, roots and a few signs that it lacks from Fira Math (copyright
//   2018-2020 Xiangdong Zeng).
// - lib/print/glyphs.json, for paper: Liberation Serif (copyright 2012 Red Hat,
//   Inc., and 2010 Google Corporation), which has the shapes and widths of Times
//   New Roman, the font of real number sense tests. The rest comes from STIX Two
//   Math (copyright 2001-2021 The STIX Fonts Project Authors).
//
// Run it after adding a character below, on a computer with Liberation 2:
//
//   curl -LO https://mirrors.ctan.org/fonts/firamath/FiraMath-Regular.otf
//   curl -LO https://mirrors.ctan.org/fonts/stix2-otf/STIXTwoMath-Regular.otf
//   npm install --no-save opentype.js
//   node scripts/bundle-glyphs.js FiraMath-Regular.otf STIXTwoMath-Regular.otf /usr/share/fonts/truetype/liberation
const fs = require("node:fs");
const path = require("node:path");
const { parse } = require("opentype.js");

const LEXEND = {
  400: "Lexend_400Regular",
  500: "Lexend_500Medium",
  600: "Lexend_600SemiBold",
  700: "Lexend_700Bold",
};
const SERIF = {
  400: "Regular",
  700: "Bold",
  italic400: "Italic",
  italic700: "BoldItalic",
};
const CHARACTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+−=<>()[],.:;?!/'’\"“”|%$&-–×÷·…≈≤≥±°π*";
const LETTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
// Lexend's are narrower than TeX's, so they get some space on both sides.
const WIDER = "+−=<>×÷≈≤≥±";
const SPACE = 70;
const SIGNS = "√⋅⋯→←⇒∘∠θ≡≠{}∪∩∅∈⊂";
// Fira Math has none, so it is drawn here: the outside, and the hole the other way around.
const TRIANGLE = [800, 680, 0, "M50 0L400 680L750 0ZM150 62L650 62L400 548Z"];
// The fonts' names for their larger versions of ( ) and √.
const FIRA_TALL = [1, 2, 4, 6].map((n) => ({
  "(": `uni0028.size${n}`,
  ")": `uni0029.size${n}`,
  "√": `uni221A.size${n}`,
}));
const STIX_TALL = [1, 2, 4, 6].map((n, i) => ({
  "(": `parenleft.s${n}`,
  ")": `parenright.s${n}`,
  "√": `uni221A.s${Math.min(i + 1, 3)}`,
}));

const load = (file) => parse(new Uint8Array(fs.readFileSync(file)).buffer);

/** Numbers are thousandths of the font size, and y points up. */
const outline = (font, glyph, space = 0) => {
  const scale = 1000 / font.unitsPerEm;
  const { y1, y2 } = glyph.getBoundingBox();
  const commands = glyph.path.commands.map(({ type, x1, y1, x2, y2, x, y }) => {
    const points = [
      [x1, y1],
      [x2, y2],
      [x, y],
    ].filter(([value]) => value !== undefined);
    const numbers = points
      .flatMap(([a, b]) => [a * scale + space, b * scale])
      .map(Math.round);
    return type + numbers.join(" ");
  });
  return [
    Math.round(glyph.advanceWidth * scale + 2 * space),
    Math.round(y2 * scale),
    Math.round(-y1 * scale),
    commands.join(""),
  ];
};

const glyphNamed = (font, name) => {
  for (let index = 0; index < font.glyphs.length; index++) {
    const glyph = font.glyphs.get(index);
    if (glyph.name === name) return glyph;
  }
  throw new Error(`the font has no ${name}`);
};

const glyphFor = (font, character) => {
  const glyph = font.charToGlyph(character);
  if (!glyph.index) throw new Error(`the font has no ${character}`);
  return glyph;
};

const outlines = (font, characters, spaceFor = () => 0) =>
  Object.fromEntries(
    Array.from(characters, (character) => [
      character,
      outline(font, glyphFor(font, character), spaceFor(character)),
    ]),
  );

const signs = (font, tall) => ({
  signs: { ...outlines(font, SIGNS), "△": TRIANGLE },
  ...Object.fromEntries(
    tall.map((names, i) => [
      `size${i + 1}`,
      Object.fromEntries(
        Object.entries(names).map(([sign, name]) => [
          sign,
          outline(font, glyphNamed(font, name)),
        ]),
      ),
    ]),
  ),
});

const save = (name, glyphs) => {
  const target = path.join(__dirname, "..", name);
  fs.writeFileSync(target, `${JSON.stringify(glyphs, null, 1)}\n`);
  const size = fs.statSync(target).size / 1024;
  console.log(`${target}: ${size.toFixed(0)} KB`);
};

const [firaMath, stixMath, liberation] = process.argv.slice(2);

const screen = {};
for (const [weight, file] of Object.entries(LEXEND)) {
  const font = load(path.join(__dirname, `../assets/fonts/lexend/${file}.ttf`));
  screen[weight] = outlines(font, CHARACTERS, (character) =>
    WIDER.includes(character) ? SPACE : 0,
  );
}
save("lib/latex/glyphs.json", {
  ...screen,
  ...signs(load(firaMath), FIRA_TALL),
});

const paper = {};
for (const [name, style] of Object.entries(SERIF)) {
  const font = load(path.join(liberation, `LiberationSerif-${style}.ttf`));
  paper[name] = outlines(
    font,
    name.startsWith("italic") ? LETTERS : `${CHARACTERS}²³½⅓⅔¼¾àáçèéêíñóöúü`,
  );
}
save("lib/print/glyphs.json", {
  ...paper,
  ...signs(load(stixMath), STIX_TALL),
});
