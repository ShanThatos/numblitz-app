import plugin from "tailwindcss/plugin";
import { COLORS, Colors, DARK, LIGHT } from "./colors";

const names = Object.keys(COLORS) as (keyof Colors)[];

/** What `dark` changes of `light`, as CSS variables. */
const variables = (colors: Colors, before?: Colors) =>
  Object.fromEntries(
    names
      .filter((name) => colors[name] !== before?.[name])
      .map((name) => [`--${name}`, colors[name]]),
  );

/**
 * Gives `global.css` the colors. On the website `lib/theme.tsx` sets the class
 * `dark`, because someone can choose another mode than their device has. iOS
 * knows that choice itself, and NativeWind refuses `:root.dark` there.
 */
export default plugin(
  (api) => {
    api.addBase({
      ":root": variables(LIGHT),
      "@media native and (prefers-color-scheme: dark)": {
        ":root": variables(DARK, LIGHT),
      },
      "html.dark": variables(DARK, LIGHT),
    });
  },
  {
    theme: {
      extend: {
        colors: Object.fromEntries(
          names.map((name) => [name, `var(--${name})`]),
        ),
      },
    },
  },
);
