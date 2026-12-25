import { loadTricks } from "~/lib/site/pageData";
import { LISTED_PATHS, siteUrl } from "~/lib/site/pageHead";
import { trickPath } from "~/lib/trickPage";

/** Tells search engines about every page, new tricks included. */
export async function GET() {
  const tricks = await loadTricks();
  // An incomplete list would look as if the tricks were gone.
  if (!tricks) return new Response("Try again later", { status: 503 });
  const urls = [...LISTED_PATHS, ...tricks.map(trickPath)].map(
    (path) => `<url><loc>${siteUrl(path)}</loc></url>`,
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`,
    {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    },
  );
}
