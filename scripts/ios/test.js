// Uses the iOS app on a simulator the way a learner would, and keeps pictures.
//
//   node scripts/ios/test.js <simulator id> <folder for pictures> [--time-limit]
//
// The app must be built with EXPO_PUBLIC_SUPABASE_API_URL=http://localhost:4010.
// .github/workflows/ios.yml does that and runs this. Exits 1 if anything failed.
// --time-limit also lets a quiz run out of time, which takes 5 minutes.
const fs = require("node:fs");
const os = require("node:os");
const backend = require("./backend");
const { Phone, sleep } = require("./phone");

const [udid, outDir] = process.argv.slice(2);
const TIME_LIMIT = process.argv.includes("--time-limit");
const TOTAL = 20;
const HOME = "Type a problem or a trick";
const ELEVEN = "Multiplying by 11";

fs.mkdirSync(outDir, { recursive: true });
const phone = new Phone(udid, outDir);
const { state } = backend;
let failures = 0;

const expect = (condition, message) => {
  if (!condition) throw new Error(message);
};

// Each check starts the app again, so one failure does not cause the next.
const check = async (name, run) => {
  const started = Date.now();
  const seconds = () => `${((Date.now() - started) / 1000).toFixed(0)}s`;
  let opened = "never";
  try {
    await phone.launch();
    await phone.find(HOME);
    opened = seconds();
    await run();
    expect(phone.isRunning(), "the app closed itself");
    console.log(`OK    ${name} (${seconds()}, opened in ${opened})`);
  } catch (error) {
    failures++;
    console.log(
      `FAIL  ${name} (${seconds()}, opened in ${opened}, load ${os.loadavg()[0].toFixed(1)}): ${error.message}`,
    );
    try {
      phone.shot(`FAIL ${name}`);
      await phone.saveTree(`FAIL ${name}`);
    } catch (inner) {
      console.log(`      no picture: ${inner.message}`);
    }
  }
};

// What the search box reported to the app, one entry for each change.
const typedLately = () => {
  try {
    const log = phone.log("3m");
    return [...log.matchAll(/Search box: (.*)$/gm)]
      .map(([, text]) => text)
      .slice(-12);
  } catch (error) {
    return `unknown: ${error.message}`;
  }
};

const searchBox = (elements) =>
  elements.find(({ type }) => type === "TextField");

const openSearch = async () => {
  await phone.tap(HOME);
  await phone.waitUntil("the search box", searchBox);
  await sleep(1000);
};

const boxShows = async (text) => {
  let shown;
  try {
    await phone.waitUntil(`"${text}" in the search box`, (elements) => {
      shown = searchBox(elements)?.value;
      return shown === text;
    });
  } catch (error) {
    // More letters here than are shown means that the app lost them. The same
    // letters means that they never reached the app's code.
    throw new Error(
      `${error.message}: it shows "${shown}", the app was told ${JSON.stringify(typedLately())} and searched for ${JSON.stringify(state.searches)}`,
    );
  }
};

const search = async (text) => {
  state.searches = [];
  await phone.type(text);
  await boxShows(text);
};

const openEleven = async () => {
  // The first drawer is already open.
  await phone.tapWhenStill(ELEVEN);
  await phone.find("Quiz, 5:00");
  await phone.waitGone(HOME);
};

const startQuiz = async () => {
  const before = state.quizzes.length;
  await phone.tap("Quiz, 5:00");
  await phone.find(`1 of ${TOTAL}`);
  await sleep(1500);
  expect(
    state.quizzes.length === before + 1,
    `the quiz asked for problems ${state.quizzes.length - before} times`,
  );
  return state.quizzes.at(-1).problems;
};

const pressKeys = async (keys) => {
  const elements = await phone.elements();
  for (const label of keys) {
    // The question can hold the same digit, so take the lowest one.
    const key = elements
      .filter((x) => x.label === label && phone.isOnScreen(x))
      .sort((a, b) => b.y + b.height / 2 - (a.y + a.height / 2))[0];
    expect(key, `no ${label} key`);
    await phone.tapElement(key);
  }
};

// Every quiz here belongs to a trick that works from right to left, so the
// digits are typed last one first.
const keysFor = (answer) => {
  const text = answer.replace(/^\$|\$$/g, "");
  const parts = text
    .replace("-", "")
    .replace(/\\frac\{(.+)\}\{(.+)\}/, " $1 $2")
    .trim()
    .split(" ");
  return [
    ...(text.startsWith("-") ? ["Plus or minus"] : []),
    ...parts.flatMap((part, index) => [
      ...(index ? ["Next box"] : []),
      ...[...part].reverse(),
    ]),
  ];
};

// Answers every question. `mistakes` holds the question numbers to get wrong,
// and `blanks` the ones to leave empty.
const answerAll = async (problems, { mistakes = [], blanks = [], name }) => {
  const pictured = new Set();
  for (const [index, problem] of problems.entries()) {
    const number = index + 1;
    await phone.find(`${number} of ${TOTAL}`);
    if (!blanks.includes(number)) {
      const wrong = mistakes.includes(number);
      if (problem.format === "multiplechoice") {
        await sleep(500);
        const letter = wrong
          ? [..."AB"].find((x) => x !== problem.answer)
          : problem.answer;
        // The letter is read out with the choice, such as "B, 3 over 4".
        await phone.tap(new RegExp(`^${letter}\\b`));
      } else {
        const keys = keysFor(problem.answer);
        await pressKeys(wrong ? ["7", ...keys] : keys);
      }
    }
    if (!pictured.has(problem.format) || mistakes.includes(number)) {
      pictured.add(problem.format);
      await sleep(700);
      phone.shot(`${name} question ${number} ${problem.format}`);
    }
    await phone.tap("Enter");
  }
};

const expectResult = async (correct, timeout) => {
  await phone.find(`${((correct * 100) / TOTAL).toFixed(0)}%`, timeout);
  await phone.find(`${correct} right`);
};

const scrollTo = async (wanted) => {
  for (let tries = 0; tries < 8; tries++) {
    if (phone.pick(await phone.elements(), wanted)) return;
    await phone.scroll();
  }
  throw new Error(`${wanted} is not on the page`);
};

const signIn = async () => {
  await phone.tap("Sign in with Google");
  await phone.find("Continue");
  phone.shot("sign in question");
  await phone.tap("Continue");
};

// A simulator that has just started is so busy that it can drop the first tap.
// So before the checks, open the app until that is quick, and tap once where
// nothing happens.
const warmUp = async () => {
  for (let tries = 1; tries <= 10; tries++) {
    const started = Date.now();
    await phone.launch();
    await phone.find(HOME, 180_000);
    const seconds = (Date.now() - started) / 1000;
    console.log(`warming up: opened in ${seconds.toFixed(0)}s`);
    await phone.tap("Tricks");
    await sleep(3000);
    if (seconds < 10) return;
  }
};

const main = async () => {
  await backend.start();
  await phone.connect();
  await phone.launch();
  await phone.settle();

  // Some of every kind of answer, from tricks that are live.
  const mixedQuiz = (
    await Promise.all(
      [
        ["difference_of_squares", 4],
        ["adding_subtracting_fractions", 4],
        ["foil_multiplying_mixed_numbers_easy", 4],
        ["comparing_fractions", 4],
        ["roman_numerals", 4],
      ].map(([trick, amount]) => backend.getProblems(trick, amount)),
    )
  ).flat();

  await warmUp();
  if (process.env.TYPING_ROUNDS) {
    const ROUNDS = Number(process.env.TYPING_ROUNDS);
    const lost = { driver: 0, finger: 0 };
    for (let round = 0; round < ROUNDS * 2; round++) {
      const how = round % 2 ? "finger" : "driver";
      try {
        await phone.launch();
        await phone.find(HOME);
        await phone.tap(HOME);
        await phone.waitUntil("the search box", searchBox);
        await sleep(1000);
        const text = "32425";
        const keys = await phone.elements();
        if (how === "driver") await phone.type(text);
        else
          for (const digit of text) {
            await phone.tapElement(
              keys.find((x) => x.type === "Key" && x.label === digit),
            );
            await sleep(200);
          }
        await sleep(2500);
        const shown = searchBox(await phone.elements())?.value;
        if (shown !== text) {
          lost[how]++;
          const log = phone
            .log("30s")
            .split("\n")
            .filter((line) => /Search (box|key)/.test(line))
            .slice(-12)
            .map((line) => line.replace(/^\S+ (\S+) .*Search/, "$1"));
          console.log(`LOST ${how} round ${round}: "${shown}"`, log);
        }
      } catch (error) {
        console.log(`round ${round} ${how}: ${error.message}`);
      }
    }
    console.log(`lost of ${ROUNDS}:`, lost, `load ${os.loadavg()[0]}`);
    return process.exit(0);
  }
  await check("home page and its drawers", async () => {
    await phone.find(ELEVEN);
    await sleep(1000);
    phone.shot("home");
    await phone.saveTree("home");
    const title = await phone.find("Tricks");
    expect(
      phone.isTablet() || title.y > 50,
      "the page title is behind the camera and clock",
    );
    await phone.tap(/^Fractions and percents, 0 of/);
    await scrollTo("Percent of a Number");
    await phone.waitGone(ELEVEN);
    await sleep(500);
    phone.shot("another drawer");
  });

  state.delay = 8000;
  await check("a slow connection", async () => {
    phone.shot("waiting for tricks");
    await phone.find(ELEVEN);
  });
  state.delay = 0;

  await check("read tricks and go back", async () => {
    await openEleven();
    await sleep(1000);
    phone.shot("trick page");
    await phone.saveTree("trick page");
    await phone.scroll();
    phone.shot("trick page scrolled");
    await phone.scroll(-0.6);
    await phone.scroll(-0.6);
    await phone.tap("Back");
    await phone.tap(/^Fractions and percents, 0 of/);
    await phone.tapWhenStill("Fractions, Decimals & Percents");
    await phone.find("Quiz, 5:00");
    await sleep(1000);
    phone.shot("trick page with a chart");
    await phone.tap("Back");
    await phone.find(HOME);
  });

  await check("search for a problem and a name", async () => {
    await openSearch();
    await search("32x25");
    await phone.find(/^3 tricks work on/);
    await sleep(500);
    phone.shot("search for a problem");
    await phone.saveTree("search");
    await phone.tap("Clear");
    await phone.find(/^Type it the way you see it/);
    phone.shot("search with nothing typed");
    await phone.type("roman");
    await phone.tapWhenStill("Roman Numerals");
    await phone.find("Quiz, 5:00");
    await phone.tap("Back");
    await phone.tap("Back");
    await phone.find(HOME);
  });

  // It used to lose the second letter now and then, but only when the app had
  // just been opened, so that is tried several times.
  await check("search box keeps every letter", async () => {
    for (let round = 1; round <= 8; round++) {
      if (round > 1) await phone.launch();
      await openSearch();
      await search("32x25");
    }
  });

  await check("search box takes signs from the app's own keys", async () => {
    await openSearch();
    await phone.type("32");
    await phone.tap("Times");
    await boxShows("32 × ");
    await phone.type("25");
    await boxShows("32 × 25");
    await phone.find(/^3 tricks work on/);
    // The same again: the app writes the same text into the box twice.
    for (let round = 1; round <= 2; round++) {
      await phone.tap("Clear");
      await phone.waitGone("Clear");
      await phone.type("46");
      await phone.tap("Squared");
      await boxShows("46^2");
    }
  });

  await check("practice without a clock", async () => {
    await openEleven();
    await phone.tap("Practice, no clock");
    await phone.find("No clock");
    const [problem] = state.quizzes.at(-1).problems;
    await pressKeys(keysFor(problem.answer));
    await phone.tap("Enter");
    await phone.find("Right");
    await phone.tap("Next");
    await phone.find(`2 of ${TOTAL}`);
    await phone.tap("Enter");
    await phone.find("The answer is");
    phone.shot("practice answer");
    await phone.tap("Leave");
    await phone.find("Practice, no clock");
  });

  await check("quiz with every answer right, then sign in", async () => {
    await openEleven();
    const problems = await startQuiz();
    await phone.saveTree("quiz page");
    await answerAll(problems, { name: "quiz" });
    await expectResult(TOTAL);
    await sleep(1000);
    phone.shot("results all right");
    expect(state.scores.length === 0, "a score was saved without an account");
    await phone.tap("Sign in");
    await phone.find("Sign in with Apple");
    await sleep(500);
    phone.shot("signed out profile");
    await signIn();
    await phone.find("Test Learner");
    await phone.tap("Back");
    await phone.waitGone("Sign in to keep this score.");
    await sleep(1000);
    expect(state.scores.length === 1, `${state.scores.length} scores saved`);
    await phone.tap("Back to the trick");
    await phone.find("Best score 100%");
    state.scores = [];
  });

  await check("quiz with mistakes, saved at the second try", async () => {
    await openEleven();
    state.nextProblems = mixedQuiz;
    state.failNextSave = true;
    const problems = await startQuiz();
    const mistakes = [3, 13];
    const blanks = [6];
    await answerAll(problems, { mistakes, blanks, name: "mixed quiz" });
    await expectResult(17);
    await phone.find("2 wrong, 1 skipped");
    await phone.find(/^This score was not saved/);
    await sleep(500);
    phone.shot("results with mistakes");
    await phone.saveTree("results");
    await phone.tap("Try again");
    await phone.waitGone(/^This score was not saved/);
    const [saved] = state.scores;
    expect(state.scores.length === 1, `${state.scores.length} scores saved`);
    expect(
      saved.result.score === 85 && saved.result.correct === 17,
      `saved ${saved.result.correct} right, ${saved.result.score}%`,
    );
    await scrollTo("No answer");
    phone.shot("results list");
    await scrollTo("17 right answers");
    await phone.tap("17 right answers");
    await phone.scroll();
    phone.shot("right answers");
    await phone.tap("Redo these 3");
    await phone.find("1 of 3");
    await phone.tap("Leave");
    await phone.find("Best score 85%");
    phone.shot("trick page with score");
  });

  await check("still signed in after a restart, with scores", async () => {
    await phone.find(/^Times one number, 1 of/);
    await phone.find(`${ELEVEN}, done`);
    await sleep(500);
    phone.shot("home with a trick done");
    await phone.tap("My scores");
    await phone.find("Test Learner");
    await phone.find(/^85%/);
    phone.shot("my scores");
    await phone.tap(/^85%/);
    await phone.find("17 right");
    await sleep(500);
    phone.shot("an earlier quiz");
    await phone.tap("Close");
    await phone.find("Test Learner");
  });

  await check("dark colors", async () => {
    await phone.tap("My scores");
    await phone.tap("Dark");
    await sleep(800);
    phone.shot("dark scores");
    await phone.tap("Back");
    await phone.find(HOME);
    phone.shot("dark home");
    await phone.tapWhenStill(`${ELEVEN}, done`);
    await phone.find("Quiz, 5:00");
    await sleep(800);
    phone.shot("dark trick page");
    await phone.tap("Back");
    await phone.tap("My scores");
    await phone.tap("Like my device");
  });

  if (TIME_LIMIT) {
    await check("quiz that runs out of time", async () => {
      await phone.tapWhenStill(`${ELEVEN}, done`);
      const problems = await startQuiz();
      for (const index of [0, 1]) {
        await phone.find(`${index + 1} of ${TOTAL}`);
        await pressKeys(keysFor(problems[index].answer));
        await phone.tap("Enter");
      }
      await sleep(270_000);
      await expectResult(2, 60_000);
      await phone.find("Time ran out");
      await sleep(500);
      phone.shot("results out of time");
    });
  }

  await check("sign out and delete the account", async () => {
    await phone.tap("My scores");
    await phone.find("Test Learner");
    await scrollTo("Sign out");
    await phone.tap("Sign out");
    await signIn();
    await phone.find("Test Learner");
    await scrollTo("Delete account");
    await phone.tap("Delete account");
    await scrollTo("Keep it");
    phone.shot("delete account question");
    await phone.tap("Keep it");
    await phone.waitGone("Delete your account?");
    expect(!state.accountsDeleted, "Keep it deleted the account");
    await phone.tap("Delete account");
    await scrollTo("Delete");
    await phone.tap("Delete");
    await phone.find(HOME);
    expect(state.accountsDeleted === 1, "the account was not deleted");
    await phone.find(ELEVEN);
    phone.shot("after deleting the account");
  });

  for (const request of new Set(state.unknown)) {
    failures++;
    console.log(`FAIL  the app asked for something unexpected: ${request}`);
  }
  console.log(failures ? `\n${failures} failed` : "\nEverything passed");
  process.exit(failures ? 1 : 0);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
