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
    "scripts/splash/",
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
      // A Zod schema and its type share a name, and TypeScript finds real repeats.
      "@typescript-eslint/no-redeclare": "off",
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
  {
    files: ["scripts/**/*.js"],
    ...typescript.configs["flat/disable-type-checked"],
  },
  {
    files: ["scripts/**/*.js"],
    languageOptions: {
      globals: { __dirname: "readonly", Buffer: "readonly" },
      parserOptions: { project: null },
    },
    rules: {
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { ignoreRestSiblings: true },
      ],
      "expo/no-env-var-destructuring": "off",
    },
  },
]);
