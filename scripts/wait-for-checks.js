const [commit] = process.argv.slice(2);
const RUNS = `https://api.github.com/repos/ShanThatos/numblitz-app/actions/workflows/checks.yml/runs?head_sha=${commit}`;
const LONGEST_WAIT = 15 * 60_000;
// GitHub answers only 60 requests an hour without a key.
const PAUSE = 20_000;

const findRuns = async () => {
  try {
    const response = await fetch(RUNS, { signal: AbortSignal.timeout(15_000) });
    if (response.ok) return (await response.json()).workflow_runs;
    console.log(`GitHub answered with HTTP ${response.status}`);
  } catch (error) {
    console.log(`GitHub didn't answer: ${error.name}`);
  }
  return [];
};

const main = async () => {
  const end = Date.now() + LONGEST_WAIT;
  while (Date.now() < end) {
    const runs = await findRuns();
    if (runs.some(({ conclusion }) => conclusion === "success")) {
      console.log(`The checks of ${commit} passed`);
      return;
    }
    if (runs.length && runs.every(({ status }) => status === "completed")) {
      throw new Error(`The checks of ${commit} failed`);
    }
    await new Promise((resolve) => setTimeout(resolve, PAUSE));
  }
  throw new Error(`The checks of ${commit} didn't finish in time`);
};

void main();
