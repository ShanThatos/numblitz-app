// Checks the live NumBlitz site the way a user would. Read-only: never signs in or saves.
//
//   node scripts/healthcheck.js [group 0-4]
//   SITE=http://localhost:8081 node scripts/healthcheck.js   # check a build before release
//
// Needs Playwright with Chromium (not a dependency of this repo).
// Prints one line per check and exits 1 if anything failed:
//   OK       passed
//   FAIL     broken
//   BLOCKED  this machine's network refused the address, so nothing was learned
// Tricks split into 5 groups, one per day. The problems of today's group are
// printed so that their answers can be worked out independently.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const SITE = process.env.SITE ?? "https://numblitz.shanthatos.dev";
const APP_STORE = "https://itunes.apple.com/lookup?id=6737863219&country=us";
const FORMATS = [
  "number",
  "decimal",
  "money",
  "fraction",
  "mixed",
  "multiplechoice",
];
const GROUPS = 5;
const QUIZ_LENGTH = 20;
const TIMEOUT = 30_000;

const env = require("../eas.json").build.production.env;
const SUPABASE = env.EXPO_PUBLIC_SUPABASE_API_URL;
const KEY = env.EXPO_PUBLIC_SUPABASE_API_KEY;
const USUAL_SERVER = `${SUPABASE}/functions/v1/problems`;

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "numblitz-health-"));
let failed = false;

// A blocked host answers 403 or fails to resolve, just like a real failure. Only
// the outside hosts count as blocked, so one of our own is never excused.
const isBlocked = (error) =>
  /(ENOTFOUND|HTTP 403 from) (itunes\.apple\.com|cdn\.jsdelivr\.net)/.test(
    String(error?.message ?? error),
  );

const expectOk = (response) => {
  const { hostname } = new URL(response.url());
  expect(response.ok(), `HTTP ${response.status()} from ${hostname}`);
};

const report = (status, name, detail = "") => {
  if (status === "FAIL") failed = true;
  console.log(`${status.padEnd(8)}${name}${detail ? `: ${detail}` : ""}`);
};

const check = async (name, run) => {
  try {
    const detail = await run();
    report("OK", name, typeof detail === "string" ? detail : "");
    return detail;
  } catch (error) {
    const message = String(error?.message ?? error).split("\n")[0];
    report(isBlocked(error) ? "BLOCKED" : "FAIL", name, message);
    return undefined;
  }
};

const expect = (condition, message) => {
  if (!condition) throw new Error(message);
};

const centralDay = () =>
  Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      day: "numeric",
    }).format(new Date()),
  );

const validateProblems = (problems, amount) => {
  expect(
    Array.isArray(problems) && problems.length === amount,
    `expected ${amount} problems, got ${problems?.length}`,
  );
  for (const problem of problems) {
    expect(problem.question, "a problem has no question");
    expect(problem.answer, "a problem has no answer");
    expect(FORMATS.includes(problem.format), `format ${problem.format}`);
    if (problem.format === "multiplechoice") {
      const index = "ABCDEFG".indexOf(problem.answer);
      expect(
        index >= 0 && index < (problem.choices?.length ?? 0),
        `answer ${problem.answer} is not one of the choices`,
      );
    }
  }
};

// The maths libraries come from a CDN. Where that is blocked, serve the same
// files from npm, so that pages can still be tested. Integrity hashes still apply.
const packages = {};
const serveFromNpm = async (context) => {
  await context.route("https://cdn.jsdelivr.net/npm/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    const [, name, version, file] =
      /^\/npm\/([\w.-]+)@([\w.-]+)\/(.+)$/.exec(pathname) ?? [];
    if (!name || file.includes("..")) return route.abort();
    const id = `${name}-${version}`;
    packages[id] ??= (async () => {
      const dir = path.join(outDir, id);
      fs.mkdirSync(dir);
      const response = await context.request.get(
        `https://registry.npmjs.org/${name}/-/${id}.tgz`,
      );
      expect(response.ok(), `npm answered ${response.status()}`);
      const archive = path.join(dir, "package.tgz");
      fs.writeFileSync(archive, await response.body());
      execFileSync("tar", ["-xzf", archive, "-C", dir]);
      return path.join(dir, "package");
    })();
    try {
      await route.fulfill({
        path: path.join(await packages[id], file),
        headers: { "access-control-allow-origin": "*" },
      });
    } catch {
      await route.abort();
    }
  });
};

const openPage = async (context, url) => {
  const page = await context.newPage();
  page.setDefaultTimeout(TIMEOUT);
  page.crashes = [];
  page.on("pageerror", (error) => page.crashes.push(error.message));
  const response = await page.goto(SITE + url);
  expectOk(response);
  return page;
};

// Runs a check on a page and keeps a screenshot when it fails.
const checkPage = (context, name, url, run) =>
  check(name, async () => {
    const page = await openPage(context, url);
    try {
      const detail = await run(page);
      expect(!page.crashes.length, `page error: ${page.crashes[0]}`);
      return detail;
    } catch (error) {
      const file = path.join(outDir, `${name.replace(/\W+/g, "-")}.png`);
      await page.screenshot({ path: file }).catch(() => undefined);
      throw new Error(
        `${String(error.message).split("\n")[0]} (screenshot: ${file})`,
      );
    } finally {
      await page.close();
    }
  });

const typeAnswer = async (page, { format, answer }, isPhone) => {
  if (format === "multiplechoice") {
    // The label is an iframe that ignores the mouse, so click where it is. Boxes
    // move while they load, so repeat until the choice is highlighted.
    const label = page
      .locator("iframe:visible")
      .nth(1 + "ABCDEFG".indexOf(answer));
    const selected = label.locator(
      "xpath=ancestor::*[contains(@class, 'border-sky-600')]",
    );
    for (let tries = 0; !(await selected.count()); tries++) {
      expect(tries < 10, `choice ${answer} cannot be selected`);
      const box = await label.boundingBox();
      const middle = [box.x + box.width / 2, box.y + box.height / 2];
      if (isPhone) await page.touchscreen.tap(...middle);
      else await page.mouse.click(...middle);
      await page.waitForTimeout(200);
    }
    return;
  }
  const text = answer.replace(/^\$|\$$/g, "");
  const parts = text
    .replace("-", "")
    .replace(/\\frac\{(.+)\}\{(.+)\}/, " $1 $2")
    .trim()
    .split(" ");
  // On a phone, tap the keys on the screen, and the box to type in.
  const press = (key, label = key) =>
    isPhone
      ? page.getByText(label, { exact: true }).last().tap()
      : page.keyboard.press(key);
  if (text.startsWith("-")) await press("-", "+/−");
  for (const [index, part] of parts.entries()) {
    if (index && isPhone) await page.getByTestId("answer-box").nth(index).tap();
    else if (index) await page.keyboard.press("Tab");
    for (const key of part) await press(key);
  }
};

// Takes a whole quiz, answers everything correctly and expects 100%.
const takeQuiz = (context, trick, isPhone = false) =>
  checkPage(
    context,
    `${isPhone ? "phone quiz" : "quiz"} ${trick.name}`,
    `/practice/${trick.category_name}/${trick.name}`,
    async (page) => {
      await page
        .frameLocator("iframe")
        .locator(".ql-editor")
        .filter({ hasText: /\S/ })
        .waitFor();
      const responses = [];
      page.on("response", (response) => {
        if (
          response.url().includes(`/generate/model/${trick.name}?`) &&
          response.request().method() === "GET"
        ) {
          responses.push(response);
        }
      });
      await page.getByText("Practice", { exact: true }).last().click();
      await page.getByText("20 questions").waitFor();
      // Lets a second request start, which would change the questions.
      await page.waitForTimeout(5000);
      expect(
        responses.length === 1,
        `the quiz asked for problems ${responses.length} times`,
      );
      const { problems } = await responses[0].json();
      validateProblems(problems, QUIZ_LENGTH);
      await page.getByText("Start", { exact: true }).click();

      for (const [index, problem] of problems.entries()) {
        await page.getByText(`${index + 1}/${QUIZ_LENGTH}`).waitFor();
        const question = page.locator("iframe:visible").first().contentFrame();
        if (problem.question.includes("$")) {
          await question.locator(".katex").first().waitFor();
        }
        expect(
          !(await question.locator(".katex-error").count()),
          `question ${index + 1} does not display`,
        );
        await typeAnswer(page, problem, isPhone);
        // Enter must submit even right after a click on a choice.
        const submit = page.getByText("Submit", { exact: true });
        if (isPhone) await submit.tap();
        else if (problem.format === "multiplechoice") {
          await page.keyboard.press("Enter");
        } else await submit.click();
      }
      await page.getByText("Quiz Results").waitFor();
      await page.getByText("100%", { exact: true }).waitFor();
      return `${QUIZ_LENGTH} questions answered, scored 100%`;
    },
  );

const main = async () => {
  const group = process.argv[2]
    ? Number(process.argv[2])
    : centralDay() % GROUPS;
  expect(group >= 0 && group < GROUPS, `group must be 0 to ${GROUPS - 1}`);

  const proxy = process.env.HTTPS_PROXY;
  const browser = await chromium.launch(
    proxy ? { proxy: { server: proxy, bypass: "localhost" } } : {},
  );
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const getJson = async (url, options) => {
    const response = await context.request.fetch(url, {
      timeout: TIMEOUT,
      ...options,
    });
    expectOk(response);
    return response.json();
  };
  // The app calls database functions with POST; some of them refuse GET.
  const table = (query) =>
    getJson(`${SUPABASE}/rest/v1/${query}`, {
      method: query.startsWith("rpc/") ? "POST" : "GET",
      headers: { apikey: KEY },
    });

  await check("database", async () => {
    expect((await table("rpc/health")) === "OK", "health() is not OK");
  });
  // The database gives out the backup server's address when the usual one does
  // not answer. Quizzes still work then, but the usual server needs fixing.
  const server = await check("problem server address", async () => {
    const url = await table("rpc/get_numblitz_server");
    expect(
      url,
      "the database gives no address, so the app cannot load problems",
    );
    expect(url === USUAL_SERVER, `the app is using the backup, ${url}`);
    return url;
  });
  const api = server ?? USUAL_SERVER;
  const serverUp = await check("problem server", async () => {
    expect((await getJson(api)).status === "ok", "unexpected answer");
    return api;
  });

  let tricks = [];
  await check("trick list", async () => {
    const [models, categories] = await Promise.all([
      table("mathgen_models_view?select=name,category_name&order=name"),
      table("mathgen_categories?select=name"),
    ]);
    tricks = models;
    expect(tricks.length, "there are no visible tricks");
    const known = new Set(categories.map(({ name }) => name));
    const lost = tricks.filter((trick) => !known.has(trick.category_name));
    expect(!lost.length, `no category for ${lost.map((x) => x.name)}`);
    return `${tricks.length} visible`;
  });

  const today = tricks.filter((_, index) => index % GROUPS === group);
  const samples = {};
  if (serverUp) {
    // Two at a time, to go easy on the server.
    const queue = [...tricks];
    const broken = [];
    const work = async () => {
      for (let trick; (trick = queue.shift());) {
        try {
          const { problems } = await getJson(
            `${api}/generate/model/${trick.name}?amount=3`,
          );
          validateProblems(problems, 3);
          samples[trick.name] = problems;
        } catch (error) {
          broken.push(`${trick.name} (${error.message.split("\n")[0]})`);
        }
      }
    };
    await Promise.all([work(), work()]);
    await check("every trick makes problems", async () => {
      expect(!broken.length, broken.join(", "));
      return `${tricks.length} tricks`;
    });
  }

  await check("App Store listing", async () => {
    const { resultCount, results } = await getJson(APP_STORE);
    expect(resultCount === 1, "the app is not listed");
    return `version ${results[0].version}`;
  });

  let cdnBlocked = false;
  await check("maths display files (CDN)", async () => {
    try {
      const response = await context.request.get(
        "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js",
        { timeout: TIMEOUT },
      );
      expectOk(response);
    } catch (error) {
      cdnBlocked = isBlocked(error);
      if (cdnBlocked) await serveFromNpm(context);
      throw error;
    }
  });

  await checkPage(context, "home page", "/", async (page) => {
    await page.getByText("Dashboard", { exact: true }).waitFor();
    await page.getByText("Sign in with Google").waitFor();
  });
  await checkPage(context, "practice page", "/practice", async (page) => {
    await page.getByText("Multiplying by X").click();
    await page.getByText("Multiplying by 11", { exact: true }).waitFor();
  });

  // One typed quiz and one multiple choice quiz, different ones each day.
  const isChoice = (trick) =>
    samples[trick.name]?.every(({ format }) => format === "multiplechoice");
  const day = centralDay();
  for (const list of [
    tricks.filter((trick) => samples[trick.name] && !isChoice(trick)),
    tricks.filter(isChoice),
  ]) {
    if (list.length) await takeQuiz(context, list[day % list.length]);
  }

  // A small Android phone, with the browser's own bars taken off its height.
  const phone = await browser.newContext({
    viewport: { width: 360, height: 560 },
    isMobile: true,
    hasTouch: true,
  });
  if (cdnBlocked) await serveFromNpm(phone);
  const withProblems = tricks.filter((trick) => samples[trick.name]);
  if (withProblems.length) {
    await takeQuiz(phone, withProblems[day % withProblems.length], true);
  }

  await browser.close();

  console.log(`\nWork out these answers (group ${group}):`);
  for (const { name } of today) {
    for (const { question, choices, answer, units } of samples[name] ?? []) {
      console.log(
        `${name} | ${question}${choices ? ` | ${choices.map((choice, index) => `${"ABCDEFG"[index]}) ${choice}`).join("  ")}` : ""} | ${answer}${units ? ` ${units}` : ""}`,
      );
    }
  }
  process.exitCode = failed ? 1 : 0;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
