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
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const LIVE_SITE = "https://numblitz.app";
const SITE = process.env.SITE ?? LIVE_SITE;
const IS_LIVE = SITE === LIVE_SITE;
// Its links are in emails, and search results, so they must keep working.
const OLD_SITE = "https://numblitz.shanthatos.dev";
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
/** A quiz without a clock is shorter. */
const UNTIMED_QUIZ_LENGTH = 10;
const TIMEOUT = 30_000;
const TABS = {
  mental: "Mental Math",
  concepts: "Concepts",
  problems: "Problem Solving",
};

const settings = require("./settings");
const SUPABASE = settings.EXPO_PUBLIC_SUPABASE_API_URL;
const KEY = settings.EXPO_PUBLIC_SUPABASE_API_KEY;
const PROBLEM_SERVER = `${SUPABASE}/functions/v1/problems`;

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "numblitz-health-"));
let failed = false;

// A blocked host answers 403 or fails to resolve, just like a real failure. Only
// Apple's counts as blocked, so one of our own is never excused.
const isBlocked = (error) =>
  /(ENOTFOUND|HTTP 403 from) itunes\.apple\.com/.test(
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

// A build before its release has nothing to do with these.
const checkLive = async (name, run) => (IS_LIVE ? check(name, run) : undefined);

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

// The digits of a trick that works from right to left are typed last one first.
const typeAnswer = async (page, { format, answer }, isRightToLeft, isPhone) => {
  if (format === "multiplechoice") {
    const choice = page.getByRole("radio").nth("ABCDEFG".indexOf(answer));
    if (isPhone) await choice.tap();
    else await choice.click();
    expect(
      (await choice.getAttribute("aria-checked")) === "true",
      `choice ${answer} cannot be selected`,
    );
    return;
  }
  const text = answer.replace(/^\$|\$$/g, "");
  const parts = text
    .replace("-", "")
    .replace(/\\frac\{(.+)\}\{(.+)\}/, " $1 $2")
    .trim()
    .split(" ");
  // On a phone, tap the keys on the screen.
  const press = (key, label = key) =>
    isPhone
      ? page.getByRole("button", { name: label, exact: true }).tap()
      : page.keyboard.press(key);
  if (text.startsWith("-")) await press("-", "Plus or minus");
  for (const [index, part] of parts.entries()) {
    if (index) await press("Tab", "Next box");
    const keys = Array.from(part);
    if (isRightToLeft) keys.reverse();
    for (const key of keys) {
      await press(key, key === "." ? "Decimal point" : key);
    }
  }
  const typed = await page
    .getByTestId("answer-box")
    .evaluateAll((boxes) => boxes.map((box) => box.textContent).join(" "));
  expect(
    typed === parts.join(" ").replace(/^/, text.startsWith("-") ? "−" : ""),
    `typing ${text} shows ${typed}`,
  );
};

const expectQuestion = async (page, { question }, number) => {
  const [digits] = /\d+/.exec(question.replace(/\\[a-z]+/g, " ")) ?? [];
  if (digits) {
    // Math is a drawing, with what it says as its label.
    const math = page.getByRole("img", { name: digits });
    const words = page.getByText(digits);
    await math
      .or(words)
      .filter({ visible: true })
      .first()
      .waitFor()
      .catch(() => {
        throw new Error(`question ${number} does not display`);
      });
  }
};

// A topic for members explains everything, but has no quiz for a visitor.
const checkLock = (context, trick) =>
  checkPage(
    context,
    `lock of ${trick.name}`,
    `/practice/${trick.category_name}/${trick.name}`,
    async (page) => {
      await page.getByRole("heading", { name: trick.title }).first().waitFor();
      await page.getByRole("button", { name: "See the Membership" }).waitFor();
      const quizzes = page.getByRole("button", { name: /quiz$|^Practice$/i });
      expect((await quizzes.count()) === 0, "a visitor can start a quiz");
      const status = await page.evaluate(
        async (url) => (await fetch(url)).status,
        `${PROBLEM_SERVER}/generate/model/${trick.name}?amount=3`,
      );
      expect(status === 402, `the server answered ${status}, not 402`);
    },
  );

// Takes a whole quiz, answers everything correctly and expects 100%.
const takeQuiz = (context, trick, isPhone = false) =>
  checkPage(
    context,
    `${isPhone ? "phone quiz" : "quiz"} ${trick.name}`,
    `/practice/${trick.category_name}/${trick.name}`,
    async (page) => {
      const length = trick.timed ? QUIZ_LENGTH : UNTIMED_QUIZ_LENGTH;
      const responses = [];
      page.on("response", (response) => {
        if (
          response.url().includes(`/generate/model/${trick.name}?`) &&
          response.request().method() === "GET"
        ) {
          responses.push(response);
        }
      });
      await page.getByRole("heading", { name: trick.title }).first().waitFor();
      await page
        .getByRole("button", {
          name: trick.timed ? "5-Minute Quiz" : "Quiz",
          exact: true,
        })
        .click();
      await page.getByText(`1 of ${length}`).waitFor();
      expect(
        (await page.getByRole("timer").count()) === (trick.timed ? 1 : 0),
        trick.timed ? "the clock is missing" : "it has a clock",
      );
      // Lets a second request start, which would change the questions.
      await page.waitForTimeout(5000);
      expect(
        responses.length === 1,
        `the quiz asked for problems ${responses.length} times`,
      );
      const { problems } = await responses[0].json();
      validateProblems(problems, length);

      for (const [index, problem] of problems.entries()) {
        await page.getByText(`${index + 1} of ${length}`).waitFor();
        await expectQuestion(page, problem, index + 1);
        const typing = trick.typing[problem.name] ?? trick.typing["*"];
        await typeAnswer(page, problem, typing === "right-to-left", isPhone);
        // The Enter key must submit even right after a click on a choice.
        if (isPhone) {
          await page.getByRole("button", { name: "Enter", exact: true }).tap();
        } else await page.keyboard.press("Enter");
      }
      await page.getByRole("heading", { name: "100%" }).waitFor();
      await page.getByText("Sign in to keep this score").waitFor();
      // The device remembers it without an account.
      await page.goto(SITE);
      await page.getByRole("radio", { name: /^Middle/ }).click();
      await page.getByRole("tab", { name: TABS[trick.tab] }).click();
      await page
        .getByRole("button", { name: /, [1-9]\d* of \d+ done$/ })

        .first()
        .waitFor();
      return `${length} questions answered, scored 100%`;
    },
  );

const main = async () => {
  const group = process.argv[2]
    ? Number(process.argv[2])
    : centralDay() % GROUPS;
  expect(group >= 0 && group < GROUPS, `group must be 0 to ${GROUPS - 1}`);

  const proxy = process.env.HTTPS_PROXY;
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL,
    proxy: proxy ? { server: proxy, bypass: "localhost" } : undefined,
  });
  const laptop = { viewport: { width: 1280, height: 900 } };
  const context = await browser.newContext(laptop);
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

  await checkLive("website", async () => {
    const response = await context.request.get(
      `${SITE}/commit.txt?now=${Date.now()}`,
    );
    expectOk(response);
    return `commit ${(await response.text()).trim()}`;
  });
  await check("database", async () => {
    expect((await table("rpc/health")) === "OK", "health() is not OK");
  });
  // The app asks the database where to get problems.
  await check("problem server address", async () => {
    const url = await table("rpc/get_numblitz_server");
    expect(url === PROBLEM_SERVER, `the database gives "${url}"`);
    return url;
  });
  const serverUp = await check("problem server", async () => {
    expect(
      (await getJson(PROBLEM_SERVER)).status === "ok",
      "unexpected answer",
    );
    return PROBLEM_SERVER;
  });

  // Asking for the list also deletes registrations that no parent answered in 7 days,
  // even when nobody opens the page.
  await checkLive("tournaments", async () => {
    const { contests, math_contests } = await getJson(
      `${SUPABASE}/functions/v1/contest`,
    );
    expect(
      Array.isArray(contests) && Array.isArray(math_contests),
      "unexpected answer",
    );
    // Each competition shows only after someone has read its questions, so this
    // tells in time when nobody has.
    const days = 14 * 24 * 3_600_000;
    const tests = [
      ...contests.map((x) => ({ ...x, name: `${x.level} number sense` })),
      ...math_contests.map((x) => ({ ...x, name: `${x.level} general math` })),
    ];
    const names = tests
      .map(({ opens_at, name }) => ({
        name,
        in: Date.parse(opens_at) - Date.now(),
      }))
      .filter((contest) => contest.in > 0 && contest.in < days)
      .map(({ name }) => name);
    for (const name of [
      "elementary number sense",
      "middle number sense",
      "elementary general math",
      "middle general math",
    ]) {
      const count = names.filter((x) => x === name).length;
      expect(
        count >= 2,
        `${count} of the next 2 competitions have their ${name} test. Read the hidden ones and show them`,
      );
    }
    return `${tests.length} shown`;
  });

  await checkLive("making tests", async () => {
    const kinds = ["elementary", "middle", "elementary_math", "math", "quiz"];
    for (const kind of kinds) {
      const { questions } = await getJson(
        `${SUPABASE}/functions/v1/contest/check?kind=${kind}`,
      );
      expect(questions >= 50, `${kind} has ${questions} questions`);
    }
    return kinds.join(", ");
  });

  let tricks = [];
  let drawer;
  let firstInDrawer;
  await check("trick list", async () => {
    const [visible, families] = await Promise.all([
      table(
        "tricks_view?select=name,category_name,title,family,typing,timed,for_members",
      ),
      table("trick_families?select=name,display_name,tab&order=order"),
    ]);
    tricks = visible
      .map((trick) => ({
        ...trick,
        tab: families.find(({ name }) => name === trick.family).tab,
      }))
      .sort((a, b) => (a.name < b.name ? -1 : 1));
    expect(tricks.length, "there are no visible tricks");
    const [blank] = await table("tricks_view?select=name&lesson=is.null");
    expect(!blank, `no explanation for ${blank?.name}`);
    const [alone] = await table("tricks_view?select=name&related=is.null");
    expect(!alone, `no related topics for ${alone?.name}`);
    // The last one with pages. New drawers can still be empty.
    drawer = families.findLast(({ name }) =>
      tricks.some(({ family }) => family === name),
    );
    firstInDrawer = tricks.find(({ family }) => family === drawer.name).title;
    return `${tricks.length} visible`;
  });

  const today = tricks.filter((_, index) => index % GROUPS === group);
  const samples = {};
  if (serverUp) {
    // Two at a time, to go easy on the server.
    const queue = IS_LIVE ? [...tricks] : [...today];
    const total = queue.length;
    const broken = [];
    const work = async () => {
      for (let trick; (trick = queue.shift());) {
        try {
          const { problems } = await getJson(
            `${PROBLEM_SERVER}/generate/model/${trick.name}?amount=3`,
          );
          validateProblems(problems, 3);
          samples[trick.name] = problems;
        } catch (error) {
          broken.push(`${trick.name} (${error.message.split("\n")[0]})`);
        }
      }
    };
    await Promise.all([work(), work()]);
    await check("tricks make problems", async () => {
      expect(!broken.length, broken.join(", "));
      return `${total} tricks`;
    });
  }

  await checkLive("App Store listing", async () => {
    const { resultCount, results } = await getJson(APP_STORE);
    expect(resultCount === 1, "the app is not listed");
    return `version ${results[0].version}`;
  });

  const askForPages = async () => {
    // What Google and link previews get, before the app runs.
    await check("search engines", async () => {
      const getText = async (url) => {
        const response = await context.request.get(SITE + url, {
          timeout: TIMEOUT,
        });
        expectOk(response);
        return response.text();
      };
      const sitemap = await getText("/sitemap.xml");
      const missing = tricks.filter(
        ({ category_name, name }) =>
          !sitemap.includes(`/practice/${category_name}/${name}<`),
      );
      expect(
        !missing.length,
        `not in the sitemap: ${missing.map(({ name }) => name)}`,
      );
      expect(
        !/tournament\/|profile|progress|tests/.test(sitemap),
        "a private page is listed",
      );
      expect((await getText("/robots.txt")).includes("Sitemap:"), "robots.txt");
      // Three at a time, to go easy on the server.
      const queue = [...tricks];
      const work = async () => {
        for (let trick; (trick = queue.shift());) {
          const html = await getText(
            `/practice/${trick.category_name}/${trick.name}`,
          );
          const title = trick.title.replaceAll("&", "&amp;");
          expect(
            html.includes(`<title>${title}:`) &&
              html.includes(`<h1>${title}</h1>`) &&
              html.split('id="root"')[1]?.includes(`>${title}</`) &&
              !html.includes("noindex"),
            `${trick.name} arrives without its title or words`,
          );
        }
      };
      await Promise.all([work(), work(), work()]);
      for (const url of ["/parent", "/parent/ask", "/profile"]) {
        expect((await getText(url)).includes("noindex"), `${url} is listed`);
      }
      return `${tricks.length} trick pages`;
    });

    await checkLive("links to the old address", async () => {
      const page = "/practice/multiplying/multiplying_by_25?from=old";
      const response = await context.request.get(OLD_SITE + page, {
        maxRedirects: 0,
      });
      expect(response.status() === 301, `HTTP ${response.status()}, not 301`);
      const { location } = response.headers();
      expect(location === LIVE_SITE + page, `they lead to ${location}`);
    });

    // Knowing which tricks fit a problem is what the search is for.
    await checkLive("problem search", async () => {
      const search = async (text) =>
        (
          await getJson(
            `${PROBLEM_SERVER}/search?text=${encodeURIComponent(text)}`,
          )
        ).tricks.map(({ name }) => name);
      const found = await search("32x25");
      expect(found[0] === "multiplying_by_25", `32x25 finds ${found}`);
      const none = await search("237 × 29");
      expect(!none.length, `237 × 29 finds ${none}`);
    });
  };

  const visitPages = async () => {
    await checkPage(context, "home page", "/", async (page) => {
      await page.getByRole("tab", { name: TABS[drawer.tab] }).click();
      await page
        .getByRole("button", { name: `${drawer.display_name}, 0 of` })
        .click();
      await page
        .getByRole("link", { name: firstInDrawer, exact: true })
        .click();
      await page
        .getByRole("heading", { name: firstInDrawer })
        .first()
        .waitFor();
    });
    await checkPage(context, "search page", "/", async (page) => {
      await page.getByText("Type a problem or a topic").click();
      const input = page.getByRole("textbox");
      await input.fill("32x25");
      await page.getByRole("img", { name: /tricks work on/ }).waitFor();
      await input.fill("roman");
      await page.getByRole("link", { name: "Roman Numerals" }).click();
      await page.getByRole("button", { name: "5-Minute Quiz" }).waitFor();
    });
    await checkPage(context, "sections", "/", async (page) => {
      for (const name of ["Tests", "Compete", "Progress"]) {
        await page.getByRole("link", { name, exact: true }).click();
        await page
          .getByRole("heading", { name, exact: true, level: 1 })
          .waitFor();
      }
      // Every trick is on one of the tabs.
      await page.getByRole("link", { name: "Learn", exact: true }).click();
      const countTab = async () => {
        const drawers = page.getByRole("button", { name: / of \d+ done$/ });
        const names = await drawers.evaluateAll((all) =>
          all.map((x) => x.getAttribute("aria-label")),
        );
        return names.reduce(
          (sum, x) => sum + Number(/(\d+) done$/.exec(x)[1]),
          0,
        );
      };
      const count = async () => {
        let sum = 0;
        for (const tab of await page.getByRole("tab").all()) {
          await tab.click();
          sum += await countTab();
        }
        return sum;
      };
      expect(
        (await count()) === tricks.length,
        `it lists ${await count()} tricks`,
      );
      await page.getByRole("radio", { name: "Elementary" }).click();
      await page.waitForTimeout(500);
      const easy = await count();
      expect(
        easy > 0 && easy < tricks.length,
        `elementary lists ${easy} tricks`,
      );
      return `${easy} elementary tricks`;
    });
    await checkPage(context, "sign-in page", "/profile", async (page) => {
      await page.getByText("Continue with Google").waitFor();
    });
    // The law asks for both, with a way to reach the owner.
    for (const [name, title] of [
      ["privacy", "Privacy Policy"],
      ["support", "Help"],
    ]) {
      await checkPage(context, `${name} page`, `/${name}`, async (page) => {
        await page.getByRole("heading", { name: title }).waitFor();
        for (const kind of ["mailto", "tel"]) {
          await page.locator(`a[href^="${kind}:"]`).waitFor();
        }
      });
    }
  };

  // One typed quiz and one multiple choice quiz, different ones each day.
  const isChoice = (trick) =>
    samples[trick.name]?.every(({ format }) => format === "multiplechoice");
  const day = centralDay();
  // The others are for members.
  const open = tricks.filter(
    (trick) => samples[trick.name] && !trick.for_members,
  );
  const takeQuizzes = async () => {
    const student = await browser.newContext(laptop);
    for (const list of [
      open.filter((trick) => !isChoice(trick)),
      open.filter(isChoice),
    ]) {
      if (list.length) await takeQuiz(student, list[day % list.length]);
    }

    const locked = tricks.filter((trick) => trick.for_members);
    if (locked.length) await checkLock(student, locked[day % locked.length]);
  };

  // A small Android phone, with the browser's own bars taken off its height.
  const takeQuizOnPhone = async () => {
    const phone = await browser.newContext({
      viewport: { width: 360, height: 560 },
      isMobile: true,
      hasTouch: true,
    });
    if (open.length) await takeQuiz(phone, open[day % open.length], true);
  };

  await Promise.all([
    askForPages(),
    visitPages(),
    takeQuizzes(),
    takeQuizOnPhone(),
  ]);
  await browser.close();

  console.log(`\nWork out these answers (group ${group}):`);
  for (const { name } of today) {
    for (const { question, choices, answer, units } of samples[name] ?? []) {
      console.log(
        `${name} | ${question}${choices ? ` | ${choices.map((choice, index) => `${"ABCDEFG"[index]}) ${choice}`).join("  ")}` : ""} | ${answer}${units ? ` ${units}` : ""}`,
      );
    }
  }
  // Or Node waits 5 more seconds for its open connections.
  process.exit(failed ? 1 : 0);
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
