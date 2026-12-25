// Puts KaTeX, with its fonts, in lib/mathPage/files.json, so that
// the app can show maths without downloading anything first, and in public/katex
// for the website.
//
// To update a library, change its version and integrity here, then run:
// node scripts/bundle-math.js
const { execFileSync } = require("child_process");
const { createHash } = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");

const LIBRARIES = {
  katex: {
    version: "0.16.11",
    integrity:
      "sha512-RQrI8rlHY92OLf3rho/Ts8i/XvjgguEjOkO1BEXcU3N8BqPpSzBNwV/G0Ukr+P/l3ivvJUE/Fa/CwbS6HesGNQ==",
  },
};

const download = async (name) => {
  const { version, integrity } = LIBRARIES[name];
  const response = await fetch(
    `https://registry.npmjs.org/${name}/-/${name}-${version}.tgz`,
  );
  if (!response.ok) throw new Error(`npm answered ${response.status}`);
  const archive = Buffer.from(await response.arrayBuffer());
  const actual = `sha512-${createHash("sha512").update(archive).digest("base64")}`;
  if (actual !== integrity) throw new Error(`${name} is ${actual}`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `${name}-`));
  execFileSync("tar", ["-xz", "-C", dir], { input: archive });
  return path.join(dir, "package");
};

const read = (...file) => fs.readFileSync(path.join(...file), "utf8");
// Inside a page, "</script" would end the script early.
const script = (...file) =>
  read(...file)
    .replace(/<\/script/gi, "<\\/script")
    .replace(/^\/\/# sourceMappingURL=.*$/gm, "")
    .trim();

const main = async () => {
  const katex = await download("katex");
  const katexCss = read(katex, "dist/katex.min.css").replace(
    /src:url\((fonts\/[\w-]+\.woff2)\)[^;}]*/g,
    (_, font) => {
      const data = fs.readFileSync(path.join(katex, "dist", font), "base64");
      return `src:url(data:font/woff2;base64,${data}) format("woff2")`;
    },
  );
  if (katexCss.includes("url(fonts/")) throw new Error("a font was missed");
  const files = {
    licenses: `KaTeX\n${read(katex, "LICENSE")}`,
    katexCss,
    katexJs: script(katex, "dist/katex.min.js"),
    autoRenderJs: script(katex, "dist/contrib/auto-render.min.js"),
  };
  const target = path.join(__dirname, "../lib/mathPage/files.json");
  fs.writeFileSync(target, `${JSON.stringify(files, null, 2)}\n`);

  const site = path.join(__dirname, "../public/katex");
  fs.rmSync(site, { recursive: true, force: true });
  fs.mkdirSync(path.join(site, "fonts"), { recursive: true });
  fs.writeFileSync(
    path.join(site, "katex.min.css"),
    // Every browser that runs the website reads woff2.
    read(katex, "dist/katex.min.css").replace(
      /(src:url\(fonts\/[\w-]+\.woff2\) format\("woff2"\))[^;}]*/g,
      "$1",
    ),
  );
  for (const font of fs.readdirSync(path.join(katex, "dist/fonts"))) {
    if (font.endsWith(".woff2")) {
      fs.copyFileSync(
        path.join(katex, "dist/fonts", font),
        path.join(site, "fonts", font),
      );
    }
  }
  for (const [from, to] of [
    ["dist/katex.min.js", "katex.min.js"],
    ["dist/contrib/auto-render.min.js", "auto-render.min.js"],
    ["LICENSE", "LICENSE.txt"],
  ]) {
    fs.copyFileSync(path.join(katex, from), path.join(site, to));
  }

  for (const [name, text] of Object.entries(files)) {
    console.log(name, `${Math.round(text.length / 1024)} KB`);
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
