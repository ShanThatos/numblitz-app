const { execFileSync } = require("child_process");
const { existsSync, readdirSync, readFileSync } = require("fs");
const { join } = require("path");
const { AnyMap, originalPositionFor } = require("@jridgewell/trace-mapping");

const OUT = "/tmp/website-with-maps";
const places = process.argv.slice(2);
if (places.length === 0) {
  console.error("Name the places, such as entry-abc.js:12:345");
  process.exit(1);
}

execFileSync(
  "npx",
  ["expo", "export", "-p", "web", "--source-maps", "--output-dir", OUT],
  { stdio: ["ignore", "ignore", "inherit"] },
);
const files = readdirSync(OUT, { recursive: true, encoding: "utf8" });

for (const place of places) {
  const [name, line, column] = place.split(":");
  const file = files.find((path) => path.endsWith(`/${name}`));
  if (!file || !existsSync(join(OUT, `${file}.map`))) {
    console.log(`${place}: not in this commit's website`);
    continue;
  }
  const map = new AnyMap(readFileSync(join(OUT, `${file}.map`), "utf8"));
  const found = originalPositionFor(map, {
    line: Number(line),
    column: Number(column) - 1,
  });
  console.log(`${place}: ${found.source}:${found.line} ${found.name ?? ""}`);
}
