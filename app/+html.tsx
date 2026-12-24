import {
  ScrollViewStyleReset,
  useServerDocumentContext,
} from "expo-router/html";

// This file is web-only and used to configure the root HTML for every
// web page during static rendering.
// The contents of this function only run in Node.js environments and
// do not have access to the DOM or browser APIs.
export default function Root({ children }: { children: React.ReactNode }) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } =
    useServerDocumentContext();

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="google-site-verification"
          content="mloEoZOcH1UpYIQGgqJHmQxQWmVSrFGwn8f7WyVA8HM"
        />

        <meta
          name="description"
          content="NumBlitz, Level up your mental math skills for Number Sense competitions. Discover powerful math tricks to solve problems faster and with ease. Apply what you learn with unlimited random practice problems tailored to each trick."
        />

        {/* 
          Disable body scrolling on web. This makes ScrollView components work closer to how they do on native. 
          However, body scrolling is often nice to have for mobile web. If you want to enable it, remove this line.
        */}
        <ScrollViewStyleReset />

        {/* Runs before the first page is drawn, so that dark mode never flashes white. */}
        <script dangerouslySetInnerHTML={{ __html: showSavedColors }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

// The same choice as in lib/theme.ts.
const showSavedColors = `
try {
  var mode = localStorage.getItem("color-mode");
  if (mode === "dark" || (mode !== "light" && matchMedia("(prefers-color-scheme: dark)").matches)) {
    document.documentElement.classList.add("dark");
  }
} catch (error) {}
`;
