const fs = require("node:fs");
const path = require("node:path");
const { parseEnv } = require("node:util");

module.exports = parseEnv(
  fs.readFileSync(path.join(__dirname, "../.env"), "utf8"),
);
