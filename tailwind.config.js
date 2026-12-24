const { hairlineWidth } = require("nativewind/theme");
const plugin = require("tailwindcss/plugin");
const palettes = require("./lib/theme.json");

const variables = (palette) =>
  Object.fromEntries(
    Object.entries(palette).map(([name, color]) => [`--${name}`, color]),
  );

// iOS needs a font family for each weight. So `font-bold` picks the bold font,
// and nothing sets a weight, which would make browsers thicken it again.
const fonts = {
  ".font-normal": { "font-family": "Lexend_400Regular" },
  ".font-medium": { "font-family": "Lexend_500Medium" },
  ".font-semibold": { "font-family": "Lexend_600SemiBold" },
  ".font-bold": { "font-family": "Lexend_700Bold" },
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  // Weights are fonts here, see `fonts` below.
  corePlugins: { fontWeight: false },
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
    plugin(({ addBase, addUtilities }) => {
      addBase({
        ":root": variables(palettes.light),
        ".dark:root": variables(palettes.dark),
      });
      addUtilities(fonts);
    }),
  ],
};
