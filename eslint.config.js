const js = require("@eslint/js");
const query = require("@tanstack/eslint-plugin-query");
const typescript = require("@typescript-eslint/eslint-plugin");
const expo = require("eslint-config-expo/flat");
const prettierConfig = require("eslint-config-prettier");
const prettier = require("eslint-plugin-prettier");
const { defineConfig, globalIgnores } = require("eslint/config");

module.exports = defineConfig([
  globalIgnores([
    ".expo/",
    "build/",
    "dist/",
    "public/",
    "expo-env.d.ts",
    "eslint.config.js",
    "fingerprint.config.js",
    "babel.config.js",
    "metro.config.js",
    "tailwind.config.js",
    "lib/database.types.ts",
    "scripts/",
    "supabase/functions/*/index.ts",
  ]),
  expo,
  js.configs.recommended,
  typescript.configs["flat/strict-type-checked"],
  typescript.configs["flat/stylistic-type-checked"],
  query.configs["flat/recommended"],
  prettierConfig,
  {
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
        tsconfigRootDir: __dirname,
      },
    },
    plugins: { prettier },
    rules: {
      "prettier/prettier": "error",
      "react/self-closing-comp": "error",
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "variableLike",
          format: ["camelCase", "UPPER_CASE", "PascalCase"],
        },
        {
          selector: "parameter",
          format: ["camelCase", "PascalCase"],
          leadingUnderscore: "allow",
        },
        {
          selector: "typeLike",
          format: ["PascalCase"],
        },
      ],
    },
  },
]);
