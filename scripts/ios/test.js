// Uses the iOS app on a simulator the way a learner would, and keeps pictures.
//
//   node scripts/ios/test.js <simulator id> <folder for pictures> [options]
//
// The app must be built with EXPO_PUBLIC_SUPABASE_API_URL=http://localhost:4010.
// .github/workflows/ios.yml does that and runs this. Exits 1 if anything failed.
// --time-limit also lets a quiz run out of time, which takes 5 minutes.
// --part=1 or --part=2 runs half of the checks, so that two Macs can share them.
// --only=<words> runs the checks whose names match, such as --only="search|dark".
// Some need what an earlier one did: from "sign in" to "delete the account", from
// "a parent signs up" to "grade 4 student", and the last five about updates.
const fs = require("node:fs");
const os = require("node:os");
const backend = require("./backend");
const contest = require("./contest");
const { Phone, sleep } = require("./phone");
const tutor = require("./tutor");

const [udid, outDir] = process.argv.slice(2);
const TIME_LIMIT = process.argv.includes("--time-limit");
const option = (name) =>
  process.argv.find((x) => x.startsWith(`--${name}=`))?.split("=")[1];
const PART = Number(option("part") ?? 0);
const ONLY = option("only") ? new RegExp(option("only"), "i") : null;
const TOTAL = 20;
const HOME = "Type a problem or a topic";
const ELEVEN = "Multiplying by 11";
const FIRST_DRAWER = /^Multiplying, \d+ of/;

fs.mkdirSync(outDir, { recursive: true });
const phone = new Phone(udid, outDir);
const { state } = backend;
let failures = 0;
let ran = 0;
// The half that the checks below belong to. Each half starts with a new app.
let part = 1;

const expect = (condition, message) => {
  if (!condition) throw new Error(message);
};

const until = async (what, condition, timeout = 60_000) => {
  const end = Date.now() + timeout;
  while (!condition()) {
    if (Date.now() > end) throw new Error(`waited too long for ${what}`);
    await sleep(500);
  }
};

// Each check starts the app again, so one failure does not cause the next.
const check = async (name, run) => {
  if ((PART && part !== PART) || (ONLY && !ONLY.test(name))) return;
  ran++;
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

// Taps the keys on the screen, as a learner does. The driver's own typing goes
// around them, and when the Mac is busy its letters reach the app all at once
// and get lost.
const tapKeyboard = async (digits) => {
  const elements = await phone.elements();
  for (const digit of digits) {
    const key = elements.find((x) => x.type === "Key" && x.label === digit);
    expect(key, `no ${digit} on the keyboard`);
    await phone.tapElement(key);
    await sleep(200);
  }
};

// The drawer that has a trick now. Drawers get new names without a release.
const drawerOf = async (title) => {
  const [[trick], drawers] = await Promise.all([
    backend.realJson(
      `/rest/v1/tricks_view?select=family&title=eq.${encodeURIComponent(title)}`,
    ),
    backend.realJson("/rest/v1/trick_families?select=name,display_name"),
  ]);
  const drawer = drawers.find(({ name }) => name === trick?.family);
  if (!drawer) throw new Error(`no drawer has ${title}`);
  const name = drawer.display_name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${name}, \\d+ of`, "i");
};

// On a wide iPad it is open from the start, and tapping it again changes nothing.
const openFirstDrawer = async (trick = ELEVEN) => {
  await phone.tapWhenStill(FIRST_DRAWER);
  await phone.find(trick);
};

const openEleven = async () => {
  await openFirstDrawer();
  await phone.tapWhenStill(ELEVEN);
  await phone.find("5-minute quiz");
  await phone.waitGone(HOME);
};

const startQuiz = async () => {
  const before = state.quizzes.length;
  await phone.tap("5-minute quiz");
  await phone.find(`1 of ${TOTAL}`);
  await sleep(1500);
  expect(
    state.quizzes.length === before + 1,
    `the quiz asked for problems ${state.quizzes.length - before} times`,
  );
  return state.quizzes.at(-1).problems;
};

const pressKeys = async (keys, elements) => {
  elements ??= await phone.elements();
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

// On a test every answer starts from the left.
const paperKeys = ({ answer }) => {
  // Undo what `keysFor` turned around, part by part.
  const parts = [[]];
  for (const key of keysFor(answer)) {
    if (key.length > 1) parts.push([key], []);
    else parts.at(-1).unshift(key);
  }
  return parts.flat();
};

// Answers every question. `mistakes` holds the question numbers to get wrong,
// and `blanks` the ones to leave empty.
const answerAll = async (problems, { mistakes = [], blanks = [], name }) => {
  const pictured = new Set();
  for (const [index, problem] of problems.entries()) {
    const number = index + 1;
    await phone.find(`${number} of ${TOTAL}`);
    // The keys stay where they are, so one look at the screen is enough.
    const { seen } = phone;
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
        await pressKeys(wrong ? ["7", ...keys] : keys, seen);
      }
    }
    if (!pictured.has(problem.format) || mistakes.includes(number)) {
      pictured.add(problem.format);
      await sleep(700);
      phone.shot(`${name} question ${number} ${problem.format}`);
    }
    // With choices to pick from, the button says Skip until one is picked.
    const enter = phone.pick(seen, "Enter");
    await (enter ? phone.tapElement(enter) : phone.tap("Enter"));
  }
};

const expectResult = async (correct, timeout) => {
  await phone.find(`${((correct * 100) / TOTAL).toFixed(0)}%`, timeout);
  await phone.find(`${correct} right`);
};

// Also away from the bar at the bottom, which would get the tap.
const scrollTo = async (wanted) => {
  for (let tries = 0; tries < 8; tries++) {
    const elements = await phone.elements();
    const found = phone.pick(elements, wanted);
    const bar = elements.find(
      (x) => x.type === "Link" && x.label === "Compete",
    );
    const end = bar && bar.y > phone.screen.height / 2 ? bar.y : Infinity;
    if (found && found.y + found.height < end) return;
    await phone.scroll();
  }
  throw new Error(`${wanted} is not on the page`);
};

const hasNow = async (wanted) => !!phone.pick(await phone.elements(), wanted);

const signIn = async () => {
  await phone.tap("Continue with Google");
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
    await phone.tap("Learn");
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

  // One of each kind of answer, four times. The last one asks for an estimate.
  const kinds = [
    "difference_of_squares",
    "adding_subtracting_fractions",
    "foil_multiplying_mixed_numbers_easy",
  ];
  const byKind = await Promise.all(
    kinds.map((trick) => backend.getProblems(trick, 4)),
  );
  const numberSense = [0, 1, 2, 3]
    .flatMap((i) =>
      kinds.map((trick, kind) => ({
        ...byKind[kind][i],
        name: trick,
        // Some are typed from the right, as on real tests.
        rtl: kind === 0 && i === 0,
      })),
    )
    .with(-1, {
      ...byKind[0][3],
      name: "estimate",
      question: "$923 + 78 + 4495$",
      answer: "$5496$",
      exact: 5496,
    });

  await warmUp();
  await check("home page and its drawers", async () => {
    await phone.find(FIRST_DRAWER);
    await sleep(1000);
    phone.shot("home");
    await phone.saveTree("home");
    // In the same row as the title.
    const title = await phone.find("Account");
    expect(
      phone.isTablet() || title.y > 50,
      "the page title is behind the camera and clock",
    );
    await openFirstDrawer();
    await sleep(500);
    phone.shot("a drawer");
    await phone.tapWhenStill("Concepts");
    const fractions = await drawerOf("Percent of a Number");
    await scrollTo(fractions);
    await phone.tap(fractions);
    await scrollTo("Percent of a Number");
    await phone.waitGone(ELEVEN);
    await sleep(500);
    phone.shot("another drawer");
    await phone.scroll(-0.6);
    await phone.scroll(-0.6);
    await phone.tapWhenStill("Problem solving");
    await sleep(1000);
    phone.shot("problem solving");
  });

  await check("sections and the school switch", async () => {
    for (const [section, words] of [
      ["Tests", /^Weekly competitions, Timed/],
      ["Compete", "Compete"],
      ["Progress", "Topics done"],
    ]) {
      await phone.tap(section);
      await phone.find(words);
      await sleep(1000);
      phone.shot(`section ${section}`);
      if (section !== "Tests") continue;
      // A short page ends just above the bar, and doesn't hide its last line.
      const policy = await phone.find("Privacy policy");
      const bar = await phone.find("Compete");
      expect(policy.y + policy.height <= bar.y, "the bar covers the footer");
    }
    await phone.tap("Learn");
    await phone.tapWhenStill("Concepts");
    const drawer = await drawerOf("Absolute Value");
    const { label } = await phone.find(drawer);
    await phone.tap("Elementary");
    await phone.waitUntil("fewer tricks after the switch", (elements) => {
      const now = phone.pick(elements, drawer)?.label;
      return now && now !== label;
    });
    phone.shot("elementary");
    await phone.tap("Middle school");
  });

  state.delay = 8000;
  await check("a slow connection", async () => {
    phone.shot("waiting for tricks");
    await phone.find(FIRST_DRAWER);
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
    await phone.tapWhenStill("Concepts");
    const fractions = await drawerOf("Fractions, Decimals & Percents");
    await scrollTo(fractions);
    await phone.tap(fractions);
    await sleep(1500);
    await scrollTo("Fractions, Decimals & Percents");
    await phone.tapWhenStill("Fractions, Decimals & Percents");
    await phone.find("5-minute quiz");
    await sleep(1000);
    phone.shot("trick page with a chart");
    await phone.tap("Back");
    await phone.waitGone("5-minute quiz");
    await phone.scroll(-0.6);
    await phone.find(HOME);
  });

  part = 2;
  await check("search for a problem and a name", async () => {
    await openSearch();
    state.searches = [];
    await tapKeyboard("32");
    // The next key replaces the text with what the app knows, so look first.
    await boxShows("32");
    await phone.tap("Times");
    await tapKeyboard("25");
    await boxShows("32 × 25");
    await phone.find(/^3 tricks work on/);
    await sleep(500);
    phone.shot("search for a problem");
    await phone.saveTree("search");
    await phone.tap("Clear");
    await phone.find(/^Type a problem to see which tricks/);
    phone.shot("search with nothing typed");
    for (const typed of ["r", "ro", "rom", "roma", "roman"]) {
      await phone.type(typed.slice(-1));
      await boxShows(typed);
    }
    await phone.tapWhenStill("Roman Numerals");
    await phone.find("5-minute quiz");
    await phone.tap("Back");
    await phone.tap("Back");
    await phone.find(HOME);
  });

  // The halves should take equally long, and the time limit is in the first.
  part = TIME_LIMIT ? 2 : 1;
  // The second letter is the one at risk, just after the app was opened.
  await check("search box keeps every letter", async () => {
    for (let round = 1; round <= 8; round++) {
      if (round > 1) await phone.launch();
      await openSearch();
      state.searches = [];
      await tapKeyboard("32425");
      await boxShows("32425");
    }
  });

  part = 2;
  await check("search box takes the same text from the app twice", async () => {
    await openSearch();
    for (let round = 1; round <= 3; round++) {
      await tapKeyboard("46");
      await phone.tap("Squared");
      await boxShows("46^2");
      await phone.tap("Clear");
      await phone.waitGone("Clear");
    }
  });

  part = 1;
  await check("practice without a clock", async () => {
    await openEleven();
    await phone.tap("Practice");
    await phone.waitGone("5-minute quiz");
    await phone.find(`1 of ${TOTAL}`);
    await until("the problems", () => state.quizzes.length);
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
    await phone.find("5-minute quiz");
  });

  await check("quiz with every answer right, then sign in", async () => {
    await openEleven();
    const problems = await startQuiz();
    await phone.saveTree("quiz page");
    await answerAll(problems, { name: "quiz" });
    await expectResult(TOTAL);
    await sleep(1000);
    phone.shot("results all right");
    await phone.find(/^Next: /);
    expect(state.scores.length === 0, "a score was saved without an account");
    await phone.tap("Sign in");
    await phone.find("Continue with Apple");
    await sleep(500);
    phone.shot("signed out profile");
    await phone.tap("Privacy policy");
    await phone.find("owner@example.com");
    phone.shot("privacy policy");
    await phone.tap("Back");
    await phone.find("Continue with Apple");
    await signIn();
    await phone.find("About your student");
    await phone.tap("5");
    await phone.fillBox("Student’s name", "Test Learner");
    await sleep(500);
    phone.shot("first sign-in");
    await phone.tap("Save");
    await phone.waitGone("About your student");
    await phone.find("Test Learner");
    expect(state.profile.grade === 5, "the grade was not saved");
    await phone.tap("Back");
    await phone.waitGone(/^Sign in to keep this score/);
    await sleep(1000);
    expect(state.scores.length === 1, `${state.scores.length} scores saved`);
    await phone.tap("Back to the steps");
    await phone.find("Best score 100%");
    expect(
      Object.values(state.deviceScores).join() === "100",
      "the new account did not take over the score on the device",
    );
    state.scores = [];
    state.deviceScores = {};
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
    await phone.find(/^This score wasn’t saved/);
    await sleep(500);
    phone.shot("results with mistakes");
    await phone.saveTree("results");
    await phone.tap("Try again");
    await phone.waitGone(/^This score wasn’t saved/);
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
    await phone.find(/^Multiplying, 1 of/);
    await openFirstDrawer(`${ELEVEN}, done`);
    await sleep(500);
    phone.shot("home with a trick done");
    await phone.tap("Account");
    await phone.find("Test Learner");
    await sleep(500);
    phone.shot("account");
    await phone.tap("Progress");
    await scrollTo(/^Quizzes/);
    await phone.tapWhenStill(/^Quizzes/);
    await scrollTo(/^85%/);
    phone.shot("my scores");
    await phone.tap(/^85%/);
    await phone.find("17 right");
    await sleep(500);
    phone.shot("an earlier quiz");
    await phone.tap("Close");
    await phone.find(/^85%/);
  });

  await check("dark colors", async () => {
    await phone.tap("Account");
    await phone.tap("Dark");
    await sleep(800);
    phone.shot("dark account");
    await phone.tap("Learn");
    await phone.find(HOME);
    await openFirstDrawer(`${ELEVEN}, done`);
    phone.shot("dark home");
    await phone.tapWhenStill(`${ELEVEN}, done`);
    await phone.find("5-minute quiz");
    await sleep(800);
    phone.shot("dark trick page");
    await phone.tap("Back");
    await phone.tap("Account");
    await phone.tap("Match device");
  });

  if (TIME_LIMIT) {
    await check("quiz that runs out of time", async () => {
      await openFirstDrawer(`${ELEVEN}, done`);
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
    await phone.tap("Account");
    await phone.find("Test Learner");
    await scrollTo("Sign out");
    await phone.tap("Sign out");
    await signIn();
    await phone.find("Test Learner");
    await scrollTo("Delete account");
    await phone.tap("Delete account");
    await scrollTo("Keep account");
    phone.shot("delete account question");
    await phone.tap("Keep account");
    await phone.waitGone("Delete your account?");
    expect(!state.accountsDeleted, "Keep account deleted the account");
    await phone.tap("Delete account");
    await scrollTo("Delete");
    await phone.tap("Delete");
    await phone.find(HOME);
    expect(state.accountsDeleted === 1, "the account was not deleted");
    await phone.find(/^Multiplying, 0 of/i);
    phone.shot("after deleting the account");
  });

  part = 2;
  // From here on a family signs up for the weekly competitions. These tests
  // are taken as on paper: many questions at once, in any order.
  contest.state.numberSense = numberSense;
  const lastTest = () => Object.values(contest.state.entries).at(-1);
  const openCompetitions = async () => {
    await phone.tapWhenStill("Compete");
    await phone.find("Free virtual math competition");
    await sleep(500);
  };
  // Apple allows no word about paying on the website.
  const expectNothingToBuy = async () => {
    const words = (await phone.elements()).map(({ label }) => label);
    const bad = words.find((x) =>
      /\$10\b|a month|membership|for members|\bpay\b|subscri/i.test(x),
    );
    expect(!bad, `the page speaks of paying: "${bad}"`);
  };
  const answered = (count, total) =>
    new RegExp(`^${count} of ${total} answered`);
  const goToQuestion = async (number) => {
    await phone.tap(/All questions$/);
    await phone.tap(new RegExp(`^Question ${number}, `));
    await phone.waitGone(new RegExp(`^Question ${number}, `));
    await sleep(800);
  };
  const finishTest = async (open) => {
    await phone.tap(/All questions$/);
    await sleep(500);
    // The page below has the same button at its end.
    const buttons = (await phone.elements()).filter(
      (x) => x.label === "Finish" && phone.isOnScreen(x),
    );
    expect(buttons.length, "no Finish button");
    await phone.tapElement(buttons.at(-1));
    await phone.find(`${open} questions have no answer.\nFinish now?`);
    phone.shot(`finish a test with ${open} open`);
    await phone.tap("Finish test");
  };
  const answerOnPaper = async (problem, isWrong) => {
    await pressKeys([...(isWrong ? ["7"] : []), ...paperKeys(problem)]);
    await phone.tap("Enter");
  };

  await check("a parent signs up a student with an email", async () => {
    await openCompetitions();
    phone.shot("competitions");
    await phone.saveTree("competitions");
    await expectNothingToBuy();
    await scrollTo(/Apple is not a sponsor/);
    phone.shot("competition rules");
    await expectNothingToBuy();
    // Back up, where the button is.
    await phone.scroll(-0.6);
    await phone.scroll(-0.6);
    await phone.tap("Sign up");
    await phone.find("Sign up your student");
    await phone.tap("6");
    await phone.fillBox("Student’s name", "Maya Test");
    await phone.fillBox("Your email", "parent@example.com");
    phone.shot("sign up for competitions");
    // Closes the keyboard.
    await phone.tap("Sign up your student");
    await sleep(800);
    await phone.tap("Email me a code");
    await phone.find("Check your email");
    await phone.fillBox("Code", contest.CODE);
    phone.shot("code from the email");
    await phone.tap("Check your email");
    await sleep(800);
    await phone.tap("Yes, Maya can compete");
    await phone.find("Maya’s tests");
    await sleep(500);
    phone.shot("competitions after signing up");
    await expectNothingToBuy();
    const { name, grade, email } = contest.state.signUp;
    expect(
      `${name}, ${grade}, ${email}` === "Maya Test, 6, parent@example.com",
      `signed up ${name}, ${grade}, ${email}`,
    );
    await phone.waitGone("Tutor");
  });

  await check("number sense competition", async () => {
    await openCompetitions();
    await phone.tapFirst("Start");
    await phone.find("Is this you?");
    await phone.find("Maya Test");
    phone.shot("before a test");
    await phone.tap("Yes, start the test");
    await phone.find(answered(0, 12));
    // The rules must be read before the first answer.
    await phone.find(/^Answer in any order\./);
    await sleep(1500);
    await phone.find(/^Answer in any order\./);
    phone.shot("number sense test");
    await phone.saveTree("number sense test");
    for (let i = 0; i < 6; i++) {
      await answerOnPaper(numberSense[i], i === 2);
      await phone.find(answered(i + 1, 12));
      await sleep(500);
      if (i % 2) phone.shot(`number sense test after ${i + 1}`);
    }
    await phone.tap(/All questions$/);
    await phone.find("Question 8, no answer");
    phone.shot("all questions of a test");
    await phone.tap("Question 8, no answer");
    await sleep(1000);
    await answerOnPaper(numberSense[7]);
    await phone.find(answered(7, 12));
    await sleep(800);
    phone.shot("number sense test further down");
    await until("the answers to be saved", () => lastTest().answers[7]);
    const right = numberSense.map(({ answer }) => answer);
    const { answers } = lastTest();
    expect(
      answers.length === 8 &&
        answers.every(
          (answer, i) =>
            answer === (i === 6 ? "" : right[i]) ||
            (i === 2 && !!answer && answer !== right[i]),
        ),
      `saved ${JSON.stringify(answers)} for ${JSON.stringify(right)}`,
    );
    // The clock goes on while the student is away.
    await phone.tap("Leave");
    await phone.find("The clock is running");
    phone.shot("competitions during a test");
    await phone.tap("Continue");
    await phone.find(answered(7, 12));
    await finishTest(5);
    await phone.find("22");
    await phone.find(/^Results come out /);
    await sleep(500);
    phone.shot("score before the results");
    await expectNothingToBuy();
    await phone.tap("Close");
    await phone.find("22 points");
  });

  await check("general math competition", async () => {
    const questions = contest.MATH_QUESTIONS;
    const total = questions.length;
    const choose = async (index, letter) => {
      const { choices } = questions[index];
      const label = new RegExp(`^${letter}\\b`);
      // Many questions have a B, so take the one below its question's number.
      const elements = await phone.elements();
      const top = elements.find((x) => x.label === `Question ${index + 1}`)?.y;
      const found = elements
        .filter((x) => label.test(x.label) && x.y >= top - 5)
        .sort((a, b) => a.y - b.y)[0];
      expect(
        found && phone.isOnScreen(found),
        `no ${letter} of ${choices.length} for question ${index + 1}`,
      );
      await phone.tapElement(found);
      await sleep(700);
    };
    const expectAnswer = (index, letter) =>
      until(`answer ${index + 1} to be ${letter || "empty"}`, () =>
        letter
          ? lastTest().answers[index] === letter
          : !lastTest().answers[index],
      );

    await openCompetitions();
    await phone.tapFirst("Start");
    await phone.find(/You can change your answers until time is up/);
    await phone.tap("Yes, start the test");
    await phone.find(answered(0, total));
    await sleep(1500);
    phone.shot("general math test");
    await phone.saveTree("general math test");
    await choose(0, "A");
    await expectAnswer(0, "A");
    await choose(0, "C");
    await expectAnswer(0, "C");
    await choose(1, "D");
    await expectAnswer(1, "D");
    for (const index of [2, 4]) {
      await goToQuestion(index + 1);
      await choose(index, questions[index].answer);
      await expectAnswer(index, questions[index].answer);
      phone.shot(`general math question ${index + 1}`);
    }
    await goToQuestion(6);
    await phone.find("A triangle with a base of 13 and a height of 6.");
    phone.shot("general math question with a drawing");
    // The same choice again takes it back.
    await goToQuestion(4);
    await choose(3, "A");
    await expectAnswer(3, "A");
    await choose(3, "A");
    await expectAnswer(3, "");
    await finishTest(2);
    // 3 right and 1 wrong. Skipping costs nothing.
    await phone.find("13");
    await phone.find(/^Results come out /);
  });

  contest.state.areResultsOut = true;
  await check("competition results", async () => {
    await openCompetitions();
    await scrollTo("See results");
    phone.shot("competitions when it is over");
    await phone.tapFirst("See results");
    await phone.find("22");
    await phone.find("1st of 2 in grade 6");
    await phone.find("Maya T. (you)");
    await sleep(500);
    phone.shot("ranking");
    await phone.tap("Middle school");
    await phone.find("Noah T.");
    await expectNothingToBuy();
    await phone.tap("See the whole test");
    await phone.find(/^Your time: /);
    await phone.find("Took longest");
    await sleep(800);
    phone.shot("whole test");
    await phone.saveTree("whole test");
    await phone.tap("Missed 2");
    await sleep(800);
    phone.shot("misses");
    await phone.tapFirst(/, (You typed|Skipped)/);
    await scrollTo(/^Learn the trick: /);
    const link = await phone.find(/^Learn the trick: /);
    // The solution above it has the name of the trick.
    const name = link.label.replace("Learn the trick: ", "");
    await phone.waitUntil(`the solution with ${name}`, (all) =>
      all.some(({ label }) => label === name),
    );
    await sleep(800);
    phone.shot("misses with steps");
  });

  await check("tricks that explain an idea", async () => {
    await phone.tapWhenStill("Concepts");
    for (const trick of ["Right Triangles", "Combinations & Permutations"]) {
      const drawer = await drawerOf(trick);
      await scrollTo(drawer);
      await phone.tapWhenStill(drawer);
      await sleep(1500);
      await scrollTo(trick);
      await phone.tapWhenStill(trick);
      await phone.find("5-minute quiz");
      await phone.find("The idea");
      await sleep(1000);
      phone.shot(trick);
      await phone.scroll();
      phone.shot(`${trick} scrolled`);
      await phone.scroll(-0.6);
      await phone.scroll(-0.6);
      await phone.tap("Back");
      await phone.waitGone("5-minute quiz");
    }
  });

  contest.state.member = true;
  await check("practice tests of a member", async () => {
    await phone.tap("Tests");
    await phone.find("Virtual practice tests");
    await sleep(500);
    phone.shot("tests of a member");
    await phone.tapFirst("Start");
    await phone.find(answered(0, 12));
    await sleep(1000);
    await answerOnPaper(numberSense[0]);
    await answerOnPaper(numberSense[1], true);
    await phone.find(answered(2, 12));
    await finishTest(10);
    await phone.find("The whole test");
    await phone.find("Missed 1");
    await sleep(500);
    phone.shot("practice test results");
    await phone.tap("Close");
    await phone.find("Virtual practice tests");
    await phone.tap("Progress");
    await phone.find("Maya’s progress");
    await sleep(500);
    phone.shot("progress");
    await scrollTo("Topics done");
    phone.shot("progress scrolled");
    // A member who got it for free may read that, but nothing about paying.
    const words = (await phone.elements()).map(({ label }) => label);
    expect(
      !words.some((x) => /\$10\b|a month|\bpay\b/i.test(x)),
      "the progress page speaks of paying",
    );
    // The page is scrolled down, away from the button.
    await phone.tap("Tests");
    await phone.tap("Account");
    await scrollTo("Membership");
    await sleep(500);
    phone.shot("account of a member");
    await phone.waitGone("See more");
  });

  await check("math tutor of a member", async () => {
    const sentPhoto = () => tutor.state.sentPhoto;
    // The box has more than one line, so it is of another type than the others.
    const write = async (text) => {
      let box;
      await phone.waitUntil("the box to write in", (elements) => {
        box = elements.find(({ type }) => type === "TextView");
        return box;
      });
      await phone.tapElement(box);
      await phone.waitUntil("the keyboard", (elements) =>
        elements.some(({ type }) => type === "Key"),
      );
      await sleep(800);
      await phone.type(text);
    };
    const bottomOf = (element) => element.y + element.height;

    await phone.tap("Tutor");
    await phone.find("A parent’s permission");
    await phone.find(/Anthropic/);
    await sleep(800);
    phone.shot("tutor asks a parent");
    await expectNothingToBuy();
    await phone.tap("Email the code");
    await phone.fillBox("Code", tutor.CODE);
    await phone.tap("Yes, Maya can use the tutor");
    await phone.find("What are you working on?");
    await sleep(800);
    phone.shot("tutor without a chat");
    await phone.saveTree("tutor without a chat");

    await phone.tap("Add a photo");
    await phone.find("Take a photo");
    await sleep(800);
    phone.shot("tutor asks where the photo is");
    await phone.tap("Choose a photo");
    // `ios.yml` put `problem.jpg` there. iOS names each photo by the date in its file.
    await sleep(3000);
    phone.shot("choosing a photo");
    await phone.saveTree("choosing a photo");
    await phone.tapWhenStill(/^Photo, .*December 0?1\b/);
    await phone.find("Remove the photo");
    await sleep(800);
    phone.shot("tutor with a photo to send");
    await phone.tap("Send");
    await until("the photo", sentPhoto);
    await phone.find(tutor.RECTANGLE.about);
    await sleep(1500);
    phone.shot("tutor answers a photo");
    // All of it fits, so nothing has to be scrolled away.
    const { y: photoTop } = await phone.find("Your photo");
    const title = await phone.find("Math tutor");
    expect(photoTop > title.y + title.height, "the photo is scrolled away");
    await phone.saveTree("tutor answers a photo");
    const { large, small } = sentPhoto();
    console.log(`      sent ${JSON.stringify(sentPhoto())}`);
    // The file itself lies on its side.
    expect(
      large.width === 1600 && large.height === 1200,
      "the photo isn't upright, or has another size",
    );
    expect(
      small.width === 1000 && small.height === 750,
      "the small copy isn't upright, or has another size",
    );
    expect(
      !large.isPrivate && !small.isPrivate,
      "the photo says where it was taken",
    );

    await write("8 of them");
    await phone.waitUntil("the question above the box and keyboard", (all) => {
      const question = phone.pick(all, /How many .* go all the way around/);
      const button = phone.pick(all, "Send");
      const keys = all.filter(({ type }) => type === "Key");
      return (
        question &&
        button &&
        bottomOf(question) <= button.y &&
        bottomOf(button) <= Math.min(...keys.map(({ y }) => y))
      );
    });
    await sleep(800);
    phone.shot("tutor with the keyboard");
    await phone.tap("Send");
    await phone.find("Area, Perimeter & Volume");
    await sleep(1500);
    phone.shot("tutor with equations");

    // The answer never arrives, but the server has it.
    tutor.state.loseNextAnswer = true;
    await write("6");
    await phone.tap("Send");
    await phone.find(/how long is the rectangle/);
    expect(
      tutor.state.chats[0].messages.length === 6,
      "the app sent a message twice",
    );

    await write("is 91 prime");
    await phone.tap("Send");
    await phone.find("Start a new chat");
    await sleep(1000);
    phone.shot("tutor asks for a new chat");
    await phone.tap("Start a new chat");
    await until("the new chat", () => tutor.state.chats.length === 2);
    await phone.waitGone("Start a new chat");
    await phone.find(tutor.RECTANGLE.about);

    // On a wide iPad they stand beside the chat.
    if (await hasNow("Past chats")) await phone.tap("Past chats");
    // Alone beside the chat, and with its day on a page of its own.
    const older = /^Area of a rectangle($|, )/;
    await phone.find(older);
    await sleep(800);
    phone.shot("past chats");
    await phone.tap(older);
    await phone.find("Start a new chat");
    await sleep(800);
    phone.shot("an older chat");
    await expectNothingToBuy();
    for (let i = 0; i < 4; i++) await phone.scroll(-0.6);
    await phone.find("Your photo");
    await sleep(800);
    phone.shot("an older chat with its photo");
  });

  // The app draws bars, cube roots and blanks itself, on every kind of page.
  contest.state.student = { name: "Maya Test", grade: 4 };
  await check("general math practice test of a grade 4 student", async () => {
    const total = contest.ELEMENTARY_MATH_QUESTIONS.length;
    await phone.tap("Tests");
    await phone.find("General math");
    // Number sense comes first.
    const starts = (await phone.elements()).filter(
      (x) => x.label === "Start" && phone.isOnScreen(x),
    );
    expect(starts.length === 2, `${starts.length} tests to start`);
    await phone.tapElement(starts[1]);
    await phone.find(answered(0, total));
    await sleep(1500);
    phone.shot("elementary general math test");
    await phone.saveTree("elementary general math test");
    await phone.scroll();
    await sleep(800);
    phone.shot("elementary general math test further down");
    for (const [i, { figure }] of contest.ELEMENTARY_MATH_QUESTIONS.entries()) {
      if (!figure) continue;
      await goToQuestion(i + 1);
      await phone.find(figure.about.replaceAll("$", ""));
      phone.shot(`elementary general math drawing in question ${i + 1}`);
    }
    await finishTest(total);
    await phone.find("The whole test");
    await sleep(800);
    phone.shot("elementary general math results");
    await phone.scroll();
    await sleep(800);
    phone.shot("elementary general math results further down");
    for (let i = 0; i < 2; i++) {
      await phone.scroll();
      await sleep(800);
      phone.shot(`elementary general math results with drawings ${i + 1}`);
    }
  });
  await check("absolute values", async () => {
    await phone.tapWhenStill("Concepts");
    const algebra = await drawerOf("Absolute Value");
    await scrollTo(algebra);
    await phone.tapWhenStill(algebra);
    await sleep(1500);
    await scrollTo("Absolute Value");
    phone.shot("drawer with absolute value");
    await phone.tapWhenStill("Absolute Value");
    await phone.find("5-minute quiz");
    for (let i = 0; i < 4; i++) {
      await sleep(1000);
      phone.shot(`Absolute Value page ${i + 1}`);
      await phone.scroll();
    }
    for (let i = 0; i < 5; i++) await phone.scroll(-0.6);
    // On the iPad this one was once wider than its box, and the answer covered
    // its second line.
    const [first, ...rest] = await backend.getProblems("absolute_value", TOTAL);
    state.nextProblems = [
      { ...first, question: "What is $|3 - 9| - |1 - 24|$?" },
      ...rest,
    ];
    await startQuiz();
    for (let number = 1; number <= 6; number++) {
      await phone.find(`${number} of ${TOTAL}`);
      await sleep(700);
      phone.shot(`Absolute Value question ${number}`);
      await phone.tap(/^(Enter|Skip)$/);
    }
  });

  // Expo sends new code to installed apps. An app fetches it when it is opened
  // or comes back, and starts again with it unless someone is busy. On coming
  // back it also says which code it runs.
  const runs = async (update) => {
    state.runningUpdate = null;
    await phone.leaveAndReturn();
    await until("the app to ask for updates", () => state.runningUpdate);
    expect(
      state.runningUpdate === update,
      `the app runs ${state.runningUpdate}, not ${update}`,
    );
  };
  const send = (update) => {
    state.runningUpdate = null;
    state.update = update;
    return update;
  };
  // Asking gives it the update. It doesn't fetch files again that it has from
  // an earlier update, so waiting for those would never end.
  const fetched = async () => {
    await until("the app to ask for updates", () => state.runningUpdate);
    await sleep(8000);
  };
  let newest;

  await check("new code is used right after opening the app", async () => {
    newest = send(backend.makeUpdate());
    await phone.launch();
    await fetched();
    await phone.find(FIRST_DRAWER);
    await runs(newest.id);
    phone.shot("home from an update");
    await openEleven();
    await sleep(1000);
    phone.shot("trick page from an update");
  });

  await check("new code is used on coming back, on the same page", async () => {
    await phone.tap("Progress");
    await phone.waitGone(FIRST_DRAWER);
    newest = send(backend.makeUpdate());
    await phone.leaveAndReturn();
    await fetched();
    await phone.waitGone(FIRST_DRAWER);
    phone.shot("progress after an update");
    await runs(newest.id);
  });

  await check("new code waits for the end of a quiz", async () => {
    await openEleven();
    const problems = await startQuiz();
    const before = newest.id;
    newest = send(backend.makeUpdate());
    await phone.leaveAndReturn();
    await fetched();
    await runs(before);
    await phone.find(`1 of ${TOTAL}`);
    await pressKeys(keysFor(problems[0].answer));
    phone.shot("quiz while an update waits");
    expect(
      state.quizzes.at(-1).problems === problems,
      "the quiz started again",
    );
    await phone.launch();
    await phone.find(FIRST_DRAWER);
    await runs(newest.id);
  });

  await check("code that can't start is thrown away", async () => {
    send(backend.makeUpdate('throw new Error("broken on purpose");'));
    // It restarts with the broken code, which closes the app. The next start
    // goes back by itself.
    await phone.launch();
    await fetched();
    // A busy Mac kept the closed app on the screen for 46 seconds.
    for (let i = 0; i < 150 && phone.isRunning(); i++) await sleep(500);
    if (!phone.isRunning()) await phone.launch();
    await phone.find(FIRST_DRAWER);
    await runs(newest.id);
    await sleep(8000);
    await phone.find(FIRST_DRAWER);
    await runs(newest.id);
  });

  await check("an update can be undone", async () => {
    state.update = backend.BACK_TO_BUILT_IN;
    await phone.launch();
    await phone.find(FIRST_DRAWER);
    await phone.leaveAndReturn();
    await sleep(8000);
    await phone.find(FIRST_DRAWER);
    await runs(state.builtInUpdate);
    // It doesn't start again for the same undo.
    for (const end = Date.now() + 5000; Date.now() < end;) {
      expect(
        phone.pick(await phone.elements(), FIRST_DRAWER),
        "the app started again",
      );
    }
    phone.shot("home after undoing an update");
  });

  for (const request of new Set(state.unknown)) {
    failures++;
    console.log(`FAIL  the app asked for something unexpected: ${request}`);
  }
  if (!ran) {
    failures++;
    console.log("FAIL  no check has such a name");
  }
  console.log(`\nTime spent: ${phone.timeSpent()}`);
  console.log(failures ? `\n${failures} failed` : "\nEverything passed");
  process.exit(failures ? 1 : 0);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
