const js = require("@eslint/js");
const query = require("@tanstack/eslint-plugin-query");
const typescript = require("@typescript-eslint/eslint-plugin");
const expo = require("eslint-config-expo/flat");
const tailwind = require("eslint-plugin-better-tailwindcss");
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
    "postcss.config.mjs",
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
    plugins: { tailwind },
    settings: {
      "better-tailwindcss": {
        entryPoint: "global.css",
        selectors: [
          { kind: "attribute", name: "^(\\w+C|c)lassName$" },
          {
            kind: "attribute",
            name: "^(\\w+C|c)lassName$",
            match: [{ type: "strings" }],
          },
          { kind: "callee", name: "^cn$", match: [{ type: "strings" }] },
        ],
      },
    },
    rules: {
      "tailwind/no-conflicting-classes": "error",
      "tailwind/no-unknown-classes": [
        "error",
        {
          ignore: [
            "^will-change-animation$",
            "^page-cover$",
            "^suggestion-room$",
          ],
        },
      ],
      // TypeScript finds these mistakes too, and here they took a third of the time.
      "import/export": "off",
      "import/namespace": "off",
      "import/no-named-as-default": "off",
      "import/no-named-as-default-member": "off",
      "import/no-unresolved": "off",
    },
  },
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
