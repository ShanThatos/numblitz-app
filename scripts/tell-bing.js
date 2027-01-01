// Tells Bing which pages of the live website are new, changed or gone (IndexNow).
//
//   node scripts/tell-bing.js seen.json        # sends, then writes seen.json
//   node scripts/tell-bing.js seen.json --dry  # only prints what it would send
//
// seen.json remembers what each page said last time. Without it every page counts as new.
// The key is no secret: Bing finds it at /<key>.txt, which shows that the site is ours.
const crypto = require("node:crypto");
const fs = require("node:fs");

const HOST = "numblitz.app";
const SITE = `https://${HOST}`;
const KEY = "031f53568fa050bf7b3f8f3da4861212";
const AT_ONCE = 6;

async function read(url) {
  const answer = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  return answer.text();
}

/** What search engines read, without the names of code files, which change with each release. */
function wordsOf(html, url) {
  const title = /<title[^>]*>([^<]*)/.exec(html)?.[1];
  const about = /<meta name="description" content="([^"]*)/.exec(html)?.[1];
  const start = html.indexOf('<div id="page-text">');
  if (!title) throw new Error(`${url} has no title`);
  // A few pages, such as the privacy policy, have their words only in the app.
  const words = (start < 0 ? "" : html.slice(start))
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
  return crypto
    .createHash("sha256")
    .update([title, about, words].join("\n"))
    .digest("hex")
    .slice(0, 16);
}

async function main() {
  const [file, dry] = process.argv.slice(2);
  if (!file) throw new Error("Name the file that remembers the pages");
  const before = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, "utf8"))
    : {};

  const sitemap = await read(`${SITE}/sitemap.xml`);
  const urls = [...sitemap.matchAll(/<loc>([^<]+)/g)].map((match) => match[1]);
  if (!urls.length) throw new Error("The sitemap is empty");
  const now = {};
  for (let i = 0; i < urls.length; i += AT_ONCE)
    await Promise.all(
      urls.slice(i, i + AT_ONCE).map(async (url) => {
        now[url] = wordsOf(await read(url), url);
      }),
    );

  const changed = urls.filter((url) => now[url] !== before[url]);
  const gone = Object.keys(before).filter((url) => !now[url]);
  const urlList = [...changed, ...gone];
  console.log(`${urls.length} pages, ${urlList.length} to tell Bing about`);
  urlList.forEach((url) => console.log(url));
  if (dry) return;

  if (urlList.length) {
    const answer = await fetch("https://www.bing.com/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: HOST, key: KEY, urlList }),
      signal: AbortSignal.timeout(30_000),
    });
    console.log(`Bing answered ${answer.status}`);
    if (!answer.ok) throw new Error(await answer.text());
  }
  fs.writeFileSync(file, JSON.stringify(now));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
