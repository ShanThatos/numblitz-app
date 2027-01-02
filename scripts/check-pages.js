// Some faults show only on Expo's servers, and only in some requests, so this asks often.
const [site] = process.argv.slice(2);
const ROUNDS = 30;
const AT_ONCE = 10;
const TIMEOUT = 15_000;
const PAGES = [
  "/",
  "/practice/multiplying/multiplying_by_25",
  "/practice/multiplying/multiplying_by_11",
  "/number-sense-practice-test",
  "/tests",
  "/support",
  "/sitemap.xml",
];

const problemOf = async (page, round) => {
  try {
    const response = await fetch(`${site}${page}?check=${round}`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });
    const text = await response.text();
    if (!response.ok) return `HTTP ${response.status}`;
    return /<\/(html|urlset)>\s*$/.test(text) ? undefined : "cut off";
  } catch (error) {
    return error.name;
  }
};

const main = async () => {
  const requests = Array.from({ length: ROUNDS }, (_, round) =>
    PAGES.map((page) => ({ page, round })),
  ).flat();
  const total = requests.length;
  const problems = [];
  const work = async () => {
    for (let next; (next = requests.shift());) {
      const problem = await problemOf(next.page, next.round);
      if (problem) problems.push(`${next.page}: ${problem}`);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  console.log(`${total - problems.length} of ${total} requests were answered`);
  if (!problems.length) return;
  console.log([...new Set(problems)].join("\n"));
  process.exitCode = 1;
};

void main();
