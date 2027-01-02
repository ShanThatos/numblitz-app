// NativeWind leaves out what it can't do on iPhones without any error.
const { readFileSync } = require("fs");
const { join } = require("path");
const tailwind = require("@tailwindcss/postcss");
const postcss = require("postcss");
const { compile } = require("react-native-css/compiler");

const FILE = join(__dirname, "../global.css");

const readClasses = (css) => {
  const classes = new Set();
  postcss.parse(css).walkRules(({ selectors }) => {
    for (const selector of selectors) {
      const names = selector.match(/(?<=\.)(\\.|[\w-])+/g);
      if (names) classes.add(names.at(-1).replace(/\\(.)/g, "$1"));
    }
  });
  return [...classes];
};

const main = async () => {
  const { css } = await postcss([tailwind()]).process(
    readFileSync(FILE, "utf8"),
    { from: FILE },
  );
  const inApp = new Map(compile(css, {}).stylesheet().s);
  const classes = readClasses(css).filter(
    (name) => name.includes(":") && !name.startsWith("web:"),
  );
  const ignored = classes.filter((name) => !inApp.has(name));
  console.log(`${classes.length} classes with a variant`);
  if (classes.length && !ignored.length) return;
  console.error(`iPhones ignore these: ${ignored.join(", ")}`);
  process.exitCode = 1;
};

void main();
