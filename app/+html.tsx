import { HomeText, TestText, TrickText } from "~/components/site/PageText";
import { SHAPE } from "~/components/ui/Logo";
import { errorScript } from "~/lib/site/errorScript";
import {
  homeData,
  knownTricks,
  PageData,
  trickData,
} from "~/lib/site/pageData";
import { pageHead, siteUrl, trickNameIn } from "~/lib/site/pageHead";
import { searchLabels } from "~/lib/site/searchLabels";
import { testSubjectIn } from "~/lib/site/testPages";
import { countVisit } from "~/lib/site/visitCounter";
import {
  ScrollViewStyleReset,
  useServerDocumentContext,
} from "expo-router/html";

export default function Root({
  children,
  pathname,
}: {
  children: React.ReactNode;
  pathname: string;
}) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } =
    useServerDocumentContext();
  const trickName = trickNameIn(pathname);
  const trick = trickName === undefined ? undefined : trickData(trickName);
  const home = pathname === "/" ? homeData() : undefined;
  const { title, description, path, isListed } = pageHead(pathname, trick);
  const test = testSubjectIn(pathname);
  const labels = searchLabels(path, trick);
  const data: PageData = [];
  if (trickName && trick) data.push([["trick", trick.name], trick]);
  if (home) {
    data.push([["tricks"], home.tricks], [["trick-families"], home.families]);
  }

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="google-site-verification"
          content="mloEoZOcH1UpYIQGgqJHmQxQWmVSrFGwn8f7WyVA8HM"
        />

        <script dangerouslySetInnerHTML={{ __html: errorScript }} />

        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={siteUrl(path)} />
        {!isListed && <meta name="robots" content="noindex" />}
        <meta property="og:site_name" content="NumBlitz" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={siteUrl(path)} />
        <meta property="og:image" content={siteUrl("/preview.png?v=5")} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta
          property="og:image:alt"
          content="NumBlitz: Competition Math for Grades 3 to 8"
        />
        <meta name="twitter:card" content="summary_large_image" />

        {labels && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: inScript(labels) }}
          />
        )}

        <ScrollViewStyleReset />

        {/* Before the words of the page, so that they never flash. */}
        <style dangerouslySetInnerHTML={{ __html: pageTextStyle }} />
        <style dangerouslySetInnerHTML={{ __html: startingStyle }} />
        <script dangerouslySetInnerHTML={{ __html: runsApp }} />

        {/* Runs before the first page is drawn, so that dark mode never flashes white. */}
        <script dangerouslySetInnerHTML={{ __html: showSavedChoices }} />
        <script dangerouslySetInnerHTML={{ __html: hideSession }} />
        {data.length > 0 && (
          <script dangerouslySetInnerHTML={{ __html: pageDataScript(data) }} />
        )}
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        <div id="starting" aria-hidden>
          <svg width="56" height="56" viewBox="0 0 44 44">
            <path d={SHAPE} fill="#E49D8E" />
          </svg>
        </div>
        {(trick ?? home ?? test) && (
          <>
            <div id="page-text">
              {trick && <TrickText trick={trick} />}
              {home && <HomeText {...home} description={description} />}
              {test && <TestText subject={test} tricks={knownTricks()} />}
            </div>
            <script dangerouslySetInnerHTML={{ __html: removePageText }} />
          </>
        )}
        {bodyNodes}
        {isListed && (
          <script dangerouslySetInnerHTML={{ __html: countVisit }} />
        )}
      </body>
    </html>
  );
}

// Must match lib/theme.tsx, lib/level.ts and SuggestionCard.tsx.
const showSavedChoices = `
try {
  var mode = localStorage.getItem("color-mode");
  if (mode === "dark" || (mode !== "light" && matchMedia("(prefers-color-scheme: dark)").matches)) {
    document.documentElement.classList.add("dark", "waits");
  }
  if (localStorage.getItem("suggests")) {
    document.documentElement.classList.add("suggests");
  }
  if ((localStorage.getItem("level") || "").indexOf("elementary") > 0) {
    document.documentElement.classList.add("waits");
  }
} catch (error) {}
`;

// Google sends people back with their session in the address. It must not stay
// there or in the history, and the router would keep it, so it goes before the
// router starts.
const hideSession = `
if (location.hash.indexOf("access_token=") > 0) {
  window.sessionFromAddress = location.hash.slice(1);
  var page = location.pathname + location.search;
  try {
    page = sessionStorage.getItem("sign-in-page") || page;
    sessionStorage.removeItem("sign-in-page");
  } catch (error) {}
  history.replaceState(null, "", page);
}
`;

// "<" could end the script.
const inScript = (value: unknown) =>
  JSON.stringify(value).replaceAll("<", "\\u003c");

const pageDataScript = (data: PageData) =>
  `window.pageData = ${inScript(data)};`;

// The words of the page are for whoever reads it without running the app, such
// as search engines. In a browser the app draws them, so they go at once.
const runsApp = `document.documentElement.classList.add("runs-app");`;
const removePageText = `document.getElementById("page-text").remove();`;
const pageTextStyle = `
.runs-app #page-text { display: none; }
html:not(.runs-app), html:not(.runs-app) body { height: auto; overflow: auto; }
html:not(.runs-app) #root { display: none; }
#page-text { max-width: 640px; margin: 0 auto; padding: 16px; font: 17px/1.5 sans-serif; color: #121014; }
`;

// One saved copy of each page goes to everyone: light, for middle school and as
// wide as a phone. Where the app would change that, the start screen stays.
const startingStyle = `
#starting { display: none; }
.runs-app.waits:not(.is-ready) #root { visibility: hidden; }
.runs-app.waits #starting { display: flex; }
@media (min-width: 900px) and (min-height: 500px) {
  .runs-app:not(.is-ready) #root { visibility: hidden; }
  .runs-app #starting { display: flex; }
}
.runs-app #starting { position: fixed; inset: 0; align-items: center; justify-content: center; pointer-events: none; animation: starting 300ms 400ms ease-out backwards; }
#starting svg { animation: beat 900ms 700ms ease-in-out infinite alternate; }
@keyframes starting { from { opacity: 0; } }
@keyframes beat { to { transform: scale(0.88); opacity: 0.6; } }
@media (prefers-reduced-motion: reduce) { #starting svg { animation: none; } }
`;
