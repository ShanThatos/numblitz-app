const { hairlineWidth } = require("nativewind/theme");
const plugin = require("tailwindcss/plugin");
const palettes = require("./lib/theme.json");

const variables = (palette) =>
  Object.fromEntries(
    Object.entries(palette).map(([name, color]) => [`--${name}`, color]),
  );

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: Object.fromEntries(
        Object.keys(palettes.light).map((name) => [name, `var(--${name})`]),
      ),
      borderWidth: {
        hairline: hairlineWidth(),
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ":root": variables(palettes.light),
        ".dark:root": variables(palettes.dark),
      });
    }),
  ],
};
