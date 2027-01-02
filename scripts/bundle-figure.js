const path = require("node:path");
const { buildSync } = require("esbuild");

const [out] = process.argv.slice(2);
if (!out) throw new Error("say where to write it");

buildSync({
  stdin: {
    contents: `
      export { layoutFigure } from "~/lib/figure/layout";
      export { toPath } from "~/lib/latex/layout";`,
    resolveDir: path.join(__dirname, ".."),
  },
  alias: { "~": path.join(__dirname, "..") },
  banner: {
    js: "// deno-lint-ignore-file\n// Made by scripts/bundle-figure.js in numblitz-app. Don't change it here.",
  },
  bundle: true,
  format: "esm",
  minify: true,
  outfile: path.resolve(out),
});
