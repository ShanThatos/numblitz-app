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
// "a family signs up" to "delete the account with a parent's code", and the last five about updates.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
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
/** A quiz without a clock is shorter. */
const UNTIMED_TOTAL = 10;
const HOME = "Type a problem or a topic";
const ELEVEN = "Multiplying by 11";
const FIRST_DRAWER = /^Multiplying, \d+ of/;

// The iPad uses what has another layout there. These do the same as on the iPhone.
const SAME_ON_TABLET = new Set([
  "a slow connection",
  "search box keeps every letter",
  "search box takes the same text from the app twice",
  "two thumbs on the keys lose no digit",
  "delete the account with a parent's code",
  "a version that is too old waits for the end of a quiz",
  "new code is used right after opening the app",
  "new code is used on coming back, on the same page",
  "new code waits for the end of a quiz",
  "code that can't start is thrown away",
  "an update can be undone",
]);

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
  if (!ONLY && phone.isTablet() && SAME_ON_TABLET.has(name)) return;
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
    throw new Error(
      `${error.message}: it shows "${shown}", and the app searched for ${JSON.stringify(state.searches)}`,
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
const drawerOf = async (title, headers) => {
  const [[trick], drawers] = await Promise.all([
    backend.realJson(
      `/rest/v1/tricks_view?select=family&title=eq.${encodeURIComponent(title)}`,
      { headers },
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
  await phone.find("5-Minute Quiz");
  await phone.waitGone(HOME);
};

const startQuiz = async (button = "5-Minute Quiz", total = TOTAL) => {
  const before = state.quizzes.length;
  await phone.tap(button);
  await phone.find(`1 of ${total}`);
  await sleep(1500);
  expect(
    state.quizzes.length === before + 1,
    `the quiz asked for problems ${state.quizzes.length - before} times`,
  );
  return state.quizzes.at(-1).problems;
};

// All at once, as a quick learner would: one call for each key takes the driver half a second.
const pressKeys = async (keys, elements) => {
  elements ??= await phone.elements();
  const pressed = keys.map((label) => {
    // The question can hold the same digit, so take the lowest one.
    const key = elements
      .filter((x) => x.label === label && phone.isOnScreen(x))
      .sort((a, b) => b.y + b.height / 2 - (a.y + a.height / 2))[0];
    expect(key, `no ${label} key`);
    return key;
  });
  await phone.typeFast(pressed, 150, 80);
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
    const wrong = mistakes.includes(number);
    const isPictured = wrong || !pictured.has(problem.format);
    // With choices to pick from, the button says Skip until one is picked.
    const enter = phone.pick(seen, "Enter");
    const entersAtOnce = enter && !isPictured;
    if (!blanks.includes(number)) {
      if (problem.format === "multiplechoice") {
        await sleep(500);
        const letter = wrong
          ? [..."AB"].find((x) => x !== problem.answer)
          : problem.answer;
        // The letter is read out with the choice, such as "B, 3 over 4".
        await phone.tap(new RegExp(`^${letter}\\b`));
      } else {
        const keys = [
          ...(wrong ? ["7"] : []),
          ...keysFor(problem.answer),
          ...(entersAtOnce ? ["Enter"] : []),
        ];
        await pressKeys(keys, seen);
        if (entersAtOnce) continue;
      }
    }
    if (isPictured) {
      pictured.add(problem.format);
      await sleep(700);
      phone.shot(`${name} question ${number} ${problem.format}`);
    }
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
      (x) => x.type === "Button" && x.label === "Compete",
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

// Opens by itself after the first sign-in: a parent's yes, then the name and grade.
const finishSignUp = async (name, grade) => {
  // On a busy Mac the window to sign in alone can take half a minute.
  await phone.find("A Parent’s Permission", 180_000);
  await phone.fillBox("Parent’s Email", "parent@example.com");
  phone.shot("ask a parent");
  // Closes the keyboard.
  await phone.tap("A Parent’s Permission");
  await sleep(800);
  await phone.tap("Email the Code");
  await phone.find("Check the Parent’s Email");
  // Apple wants the app to say who gets what a child writes to the AI.
  await phone.find(/Anthropic/);
  await phone.fillBox("Code", contest.CODE);
  phone.shot("code from the parent's email");
  await phone.tap("Check the Parent’s Email");
  await sleep(800);
  await phone.tap("Yes, I Give Permission");
  await phone.find("Who Is the Student?");
  await phone.tap(grade);
  await phone.fillBox("Student’s Name", name);
  await sleep(500);
  phone.shot("name and grade");
  await phone.tap("Save");
  await phone.waitGone("Who Is the Student?");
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
    await phone.tapWhenStill("Problem Solving");
    await sleep(1000);
    phone.shot("problem solving");
  });

  await check("sections and the school switch", async () => {
    for (const [section, words] of [
      ["Tests", /^Weekly Competitions, Timed/],
      ["Compete", "Compete"],
      ["Progress", /^of \d+ topics$/],
    ]) {
      await phone.tap(section);
      await phone.find(words);
      await sleep(1000);
      phone.shot(`section ${section}`);
      if (section !== "Tests") continue;
      // A short page ends just above the bar, and doesn't hide its last line.
      const policy = await phone.find("Privacy Policy");
      const bar = await phone.find("Compete");
      // On an iPad the bar is on top.
      const end = bar.y > phone.screen.height / 2 ? bar.y : Infinity;
      expect(policy.y + policy.height <= end, "the bar covers the footer");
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
    await phone.tap("Middle School");
  });

  // Reads the live list, as the app does, and looks for every page where a
  // learner would, which takes 3 minutes. By hand, --only="every topic" does it
  // for Elementary too and opens each page, in about 30.
  const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const labelOf = (title) => new RegExp(`^${escaped(title)}(, |$)`);
  const TAB_NAMES = [
    ["mental", "Mental Math"],
    ["concepts", "Concepts"],
    ["problems", "Problem Solving"],
  ];
  const drawersOf = async (level) => {
    const { tricks, families } = await backend.learnPages();
    return families
      .map((family) => ({
        ...family,
        titles: tricks
          .filter((x) => x.family === family.name)
          .filter((x) => level === "Middle School" || x.elementary)
          .map(({ title }) => title),
      }))
      .filter(({ titles }) => titles.length);
  };
  const openDrawer = async ({ display_name, titles }) => {
    const label = `${display_name}, `;
    const drawer = new RegExp(`^${escaped(label)}\\d+ of ${titles.length} `);
    await scrollTo(drawer);
    await phone.tapWhenStill(drawer);
    await sleep(700);
    return drawer;
  };
  const scrollToTop = async () => {
    for (let i = 0; i < 8 && !(await hasNow("Mental Math")); i++)
      await phone.scroll(-0.6);
  };

  for (const level of ["Middle School", ...(ONLY ? ["Elementary"] : [])]) {
    await check(`every topic is in its drawer, ${level}`, async () => {
      // The iPad shows the drawers beside their pages, from the same list.
      if (phone.isTablet()) return;
      await phone.tap(level);
      const drawers = await drawersOf(level);
      let missing = [];
      for (const [tab, name] of TAB_NAMES) {
        await scrollToTop();
        await phone.tap(name);
        await sleep(500);
        for (const drawer of drawers.filter((x) => x.tab === tab)) {
          const label = await openDrawer(drawer);
          // Also what is further down has a place on the page.
          const all = (await phone.elements()).filter((x) => x.height > 20);
          missing = missing.concat(
            drawer.titles
              .filter((x) => !all.some((y) => labelOf(x).test(y.label)))
              .map((x) => `${drawer.display_name}: ${x}`),
          );
          if (ONLY) phone.shot(`${level} ${drawer.display_name}`);
          await phone.tapWhenStill(label);
          await sleep(500);
        }
      }
      await scrollToTop();
      await phone.tap("Middle School");
      expect(!missing.length, `missing: ${missing.join("; ")}`);
    });
  }

  if (ONLY) {
    for (const [tab, name] of TAB_NAMES) {
      for (const drawer of await drawersOf("Middle School")) {
        if (drawer.tab !== tab) continue;
        await check(`every topic opens: ${drawer.display_name}`, async () => {
          await phone.tap(name);
          await sleep(500);
          await openDrawer(drawer);
          for (const title of drawer.titles) {
            await scrollTo(labelOf(title));
            await phone.tapWhenStill(labelOf(title));
            await phone.find("Practice");
            await phone.waitGone("Compete");
            await sleep(700);
            phone.shot(title);
            await phone.tap("Back");
            await phone.find("Compete");
          }
        });
      }
    }
  }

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
    // The link at the end goes back to Learn too, with the topic's drawer open.
    await phone.waitGone("5-Minute Quiz");
    await phone.tapWhenStill(ELEVEN);
    await phone.find("5-Minute Quiz");
    await scrollTo("All of Multiplying");
    // Up to the end, or the bar with the quiz covers it.
    await phone.scroll();
    await sleep(500);
    phone.shot("end of a trick page");
    await phone.tapWhenStill("All of Multiplying");
    await phone.waitGone("5-Minute Quiz");
    await phone.find(ELEVEN);
    await sleep(500);
    phone.shot("back to the drawer");
    await phone.scroll(-0.6);
    await phone.tapWhenStill("Concepts");
    const fractions = await drawerOf("Fractions, Decimals & Percents");
    await scrollTo(fractions);
    await phone.tap(fractions);
    await sleep(1500);
    await scrollTo("Fractions, Decimals & Percents");
    await phone.tapWhenStill("Fractions, Decimals & Percents");
    await phone.find("5-Minute Quiz");
    await sleep(1000);
    phone.shot("trick page with a chart");
    await phone.tap("Back");
    await phone.waitGone("5-Minute Quiz");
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
    await phone.find("5-Minute Quiz");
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
    await phone.waitGone("5-Minute Quiz");
    await phone.find("Show Me How");
    await until("the problems", () => state.quizzes.length);
    const [problem] = state.quizzes.at(-1).problems;
    await pressKeys(keysFor(problem.answer));
    await phone.tap("Check");
    await phone.find("1 in a row");
    await phone.tap("Next");
    await phone.waitGone("Right!");
    phone.shot("practice");
    await phone.tap("Show Me How");
    await phone.find("The answer is");
    phone.shot("practice answer");
    await phone.tap("Next Problem");
    await phone.find("Get 5 in a row");
    await phone.tap("Done");
    await phone.find("5-Minute Quiz");
  });

  await check("two thumbs on the keys lose no digit", async () => {
    await openEleven();
    await phone.tap("Practice");
    await phone.waitGone("5-Minute Quiz");
    await phone.find("Show Me How");
    await sleep(1000);
    const elements = await phone.elements();
    const keyFor = (label) =>
      elements
        .filter((x) => x.label === label && phone.isOnScreen(x))
        .sort((a, b) => b.y - a.y)[0];
    const typed = async () => {
      const box = await phone.find(/^Answer: /);
      return box.label.replace("Answer: ", "");
    };
    for (const pair of ["56", "12", "90", "74", "38"])
      await phone.tapTogether(...[...pair].map(keyFor));
    await sleep(700);
    phone.shot("two thumbs on the keys");
    const all = await typed();
    // Which of two comes first is up to iOS.
    expect(
      [...all].sort().join("") === "0123456789",
      `each digit once, and the page shows ${all}`,
    );
    // The first time it is used. Only holding it clears everything.
    await phone.tapElement(keyFor("Backspace"));
    await sleep(1500);
    const left = await typed();
    phone.shot("one digit taken back");
    expect(left === all.slice(1), `one less than ${all}, not ${left}`);

    const clear = async () => {
      const { x, y, width, height } = keyFor("Backspace");
      await phone.call("POST", `${phone.session}/wda/touchAndHold`, {
        x: x + width / 2,
        y: y + height / 2,
        duration: 0.8,
      });
      await sleep(400);
    };
    // This trick types from right to left.
    const backwards = (text) => [...text].reverse().join("");
    const fast = [
      ["5656565656", 150, 80],
      ["5656565656", 100, 99],
      ["1938475620", 80, 60],
      ["1938475620", 45, 30],
      ["5566556655", 80, 60],
    ];
    for (const [digits, every, lasting] of fast) {
      await clear();
      await phone.typeFast([...digits].map(keyFor), every, lasting);
      await sleep(900);
      const got = await typed();
      expect(
        got === backwards(digits),
        `all of ${digits} at one every ${every} ms, not ${backwards(got)} (the other way round)`,
      );
    }

    await clear();
    await pressKeys("12");
    const [four, six] = [keyFor("4"), keyFor("6")];
    await phone.swipeAcross(
      (four.x + four.width / 2) / phone.screen.width,
      (six.x + six.width / 2) / phone.screen.width,
      four.y + four.height / 2,
    );
    await sleep(500);
    await pressKeys("3");
    await sleep(500);
    const swiped = await typed();
    phone.shot("swiped over the keys");
    expect(swiped === "213", `213 after a swipe to the end, not ${swiped}`);
  });

  await check("an estimate within 5% is right", async () => {
    const drawer = await drawerOf("Estimating Sums", {
      "x-numblitz-estimates": "1",
    });
    await phone.tapWhenStill(drawer);
    await scrollTo("Estimating Sums");
    await phone.tapWhenStill("Estimating Sums");
    await phone.find("Practice");
    await sleep(1000);
    phone.shot("page about estimating");
    const before = state.quizzes.length;
    await phone.tap("Practice");
    await phone.find("Show Me How");
    await until("the problems", () => state.quizzes.length > before);
    const [{ exact }] = state.quizzes.at(-1).problems;
    await pressKeys([...String(Math.round(exact * 1.04))]);
    await phone.tap("Check");
    await phone.find(/^Right! It is about/);
    phone.shot("estimate");
  });

  await check("feedback with the keyboard open", async () => {
    await phone.tap("Tests");
    await phone.tap("Feedback");
    await phone.find("Send Feedback");
    let box;
    await phone.waitUntil("the box for feedback", (all) => {
      box = all.find(({ type }) => type === "TextView");
      return box;
    });
    await phone.tapElement(box);
    await phone.waitUntil("the button above the keyboard", (all) => {
      const button = phone.pick(all, "Send");
      const keys = all.filter(({ type }) => type === "Key");
      return (
        button &&
        keys.length > 0 &&
        button.y + button.height <= Math.min(...keys.map(({ y }) => y))
      );
    });
    await sleep(800);
    await phone.type("More tricks");
    await sleep(500);
    phone.shot("feedback with the keyboard");
    await phone.tap("Send");
    await phone.find("Thank you! We read all feedback.");
    phone.shot("feedback sent");
    expect(state.feedback.length === 1, "the feedback didn't arrive");
    await phone.tap("Done");
  });

  await check(
    "a version that is too old waits for the end of a quiz",
    async () => {
      const TITLE = "Update NumBlitz";
      await openEleven();
      await startQuiz();
      state.oldestApp = { version: "99.0.0", ios: "16.4" };
      try {
        await phone.leaveAndReturn();
        await sleep(5000);
        await phone.find(`1 of ${TOTAL}`);
        const isCovered = phone.pick(await phone.elements(), TITLE);
        expect(!isCovered, "it interrupted a quiz");
        await phone.launch();
        await phone.find(TITLE);
        await phone.find("Open the App Store");
        phone.shot("too old");
      } finally {
        state.oldestApp = null;
      }
      await phone.leaveAndReturn();
      await phone.find(HOME);
      await phone.waitGone(TITLE);
    },
  );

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
    await phone.tap("Sign In");
    await phone.find("Continue with Apple");
    await sleep(500);
    phone.shot("signed out profile");
    await phone.tap("Privacy Policy");
    await phone.find("owner@example.com");
    phone.shot("privacy policy");
    await phone.tap("Back");
    await phone.find("Continue with Apple");
    await signIn();
    await finishSignUp("Test Learner", "5");
    await phone.find("Test Learner");
    expect(state.profile.grade === 5, "the grade was not saved");
    await phone.tap("Back");
    await phone.waitGone(/^Sign in to keep this score/);
    await sleep(1000);
    expect(state.scores.length === 1, `${state.scores.length} scores saved`);
    await phone.tap("Back to the Steps");
    await phone.find("Best Score 100%");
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
    await phone.tap("Try Again");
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
    await phone.tap("Practice These 3");
    await phone.find("Get 5 in a row");
    phone.shot("practice after a quiz");
    await phone.tap("Done");
    await phone.find("Best Score 85%");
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
    // It covers the bar.
    await phone.tap("Back");
    await phone.tapWhenStill("Progress");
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
    await phone.tap("Back");
    await phone.find(HOME);
    await openFirstDrawer(`${ELEVEN}, done`);
    phone.shot("dark home");
    await phone.tapWhenStill(`${ELEVEN}, done`);
    await phone.find("5-Minute Quiz");
    await sleep(800);
    phone.shot("dark trick page");
    await phone.tap("Back");
    await phone.tap("Account");
    await phone.tap("Match Device");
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
      await phone.find("Time Ran Out");
      await sleep(500);
      phone.shot("results out of time");
    });
  }

  await check("sign out and delete the account", async () => {
    await phone.tap("Account");
    await phone.find("Test Learner");
    await scrollTo("Sign Out");
    await phone.tap("Sign Out");
    await signIn();
    await phone.find("Test Learner");
    await scrollTo("Delete Account");
    await phone.tap("Delete Account");
    await scrollTo("Keep Account");
    phone.shot("delete account question");
    await phone.tap("Keep Account");
    await phone.waitGone("Delete Your Account?");
    expect(!state.accountsDeleted, "Keep account deleted the account");
    await phone.tap("Delete Account");
    await scrollTo("Delete");
    await phone.tap("Delete");
    await phone.find(HOME);
    expect(state.accountsDeleted === 1, "the account was not deleted");
    await phone.find(/^Multiplying, 0 of/i);
    phone.shot("after deleting the account");
  });

  part = 2;
  // From here on a family takes part in the weekly competitions. These tests
  // are taken as on paper: many questions at once, in any order.
  contest.state.numberSense = numberSense;
  const lastTest = () => Object.values(contest.state.entries).at(-1);
  const openCompetitions = async () => {
    await phone.tapWhenStill("Compete");
    await phone.find("Virtual Math Competition");
    await sleep(500);
  };
  // Apple allows no word about paying on the website. The app says only these until it sells the membership.
  const FOR_MEMBERS = "Competitions are for members.";
  const MAY_SAY = [FOR_MEMBERS, "For members"];
  const expectNothingToBuy = async () => {
    const words = (await phone.elements()).map(({ label }) => label);
    const bad = words.find(
      (x) =>
        !MAY_SAY.includes(x) &&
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
    await phone.tap("Finish Test");
  };
  const answerOnPaper = async (problem, isWrong) => {
    await pressKeys([...(isWrong ? ["7"] : []), ...paperKeys(problem)]);
    await phone.tap("Enter");
  };

  await check("a family signs up and can compete", async () => {
    await openCompetitions();
    await phone.find(FOR_MEMBERS);
    phone.shot("competitions");
    await phone.saveTree("competitions");
    await expectNothingToBuy();
    await scrollTo(/Apple is not a sponsor/);
    phone.shot("competition rules");
    await expectNothingToBuy();
    // Back up, where the button is.
    await phone.scroll(-0.6);
    await phone.scroll(-0.6);
    await phone.tap("Sign In");
    await signIn();
    await finishSignUp("Maya Test", "6");
    await phone.waitGone("Sign In");
    await phone.find(FOR_MEMBERS);
    phone.shot("competitions after signing up");
    await expectNothingToBuy();
    const { parent, student } = contest.state;
    expect(
      `${student.name}, ${student.grade}, ${parent}` ===
        "Maya Test, 6, parent@example.com",
      `signed up ${student.name}, ${student.grade}, ${parent}`,
    );
    await phone.waitGone("Tutor");
  });

  contest.state.member = true;
  await check("number sense competition", async () => {
    await openCompetitions();
    // Nobody registers: a member with a parent's yes and a grade has the tests here.
    await phone.find("Maya’s Tests");
    phone.shot("competitions of a member");
    await phone.tapFirst("Start");
    await phone.find("Is This You?");
    await phone.find("Maya Test");
    phone.shot("before a test");
    await phone.tap("Yes, Start the Test");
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
    // To the end of the answer, and never back out of the test.
    await phone.swipeRight((await phone.find("Backspace")).y + 90);
    await sleep(1500);
    await phone.find(answered(6, 12));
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
    await phone.tap("Yes, Start the Test");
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
    await scrollTo("See Results");
    phone.shot("competitions when it is over");
    await phone.tapFirst("See Results");
    await phone.find("22");
    await phone.find("1st of 2 in grade 6");
    await phone.find("Maya T. (you)");
    await sleep(500);
    phone.shot("ranking");
    await phone.tap("Middle School");
    await phone.find("Noah T.");
    await expectNothingToBuy();
    await phone.tap("See the Whole Test");
    await phone.find(/^Your Time: /);
    await phone.find("Took Longest");
    await sleep(800);
    phone.shot("whole test");
    await phone.saveTree("whole test");
    await phone.tap("Missed 2");
    await sleep(800);
    phone.shot("misses");
    await phone.tapFirst(/, (You typed|Skipped)/);
    await scrollTo(/^Learn the Trick: /);
    const link = await phone.find(/^Learn the Trick: /);
    // The solution above it has the name of the trick.
    const name = link.label.replace("Learn the Trick: ", "");
    await phone.waitUntil(`the solution with ${name}`, (all) =>
      all.some(({ label }) => label === name),
    );
    await sleep(800);
    phone.shot("misses with steps");
  });

  await check("tricks that explain an idea", async () => {
    await phone.tapWhenStill("Concepts");
    for (const [trick, label] of [
      ["Pythagorean Theorem", "What the Theorem Says"],
      ["Combinations & Permutations", "Does Order Matter?"],
    ]) {
      const drawer = await drawerOf(trick);
      await scrollTo(drawer);
      await phone.tapWhenStill(drawer);
      await sleep(1500);
      await scrollTo(trick);
      await phone.tapWhenStill(trick);
      await phone.find("Quiz");
      await phone.find(label);
      await sleep(1000);
      phone.shot(trick);
      await phone.scroll();
      phone.shot(`${trick} scrolled`);
      await phone.scroll(-0.6);
      await phone.scroll(-0.6);
      await phone.tap("Back");
      await phone.waitGone("5-Minute Quiz");
    }
  });

  await check("practice tests of a member", async () => {
    await phone.tap("Tests");
    await phone.find("Number Sense Test");
    await sleep(500);
    phone.shot("tests of a member");
    await phone.tapFirst("Start: Number Sense Test");
    await phone.find(answered(0, 12));
    await sleep(1000);
    await answerOnPaper(numberSense[0]);
    await answerOnPaper(numberSense[1], true);
    await phone.find(answered(2, 12));
    await finishTest(10);
    await phone.find("The Whole Test");
    await phone.find("Missed 1");
    await sleep(500);
    phone.shot("practice test results");
    await phone.tap("Close");
    await phone.find("Number Sense Test");
    await phone.tap("Progress");
    await phone.find("Maya’s Progress");
    await sleep(500);
    phone.shot("progress");
    await scrollTo("Missed Lately");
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
    await phone.waitGone("See More");
  });

  await check("print a test and share it", async () => {
    await phone.tap("Tests");
    await scrollTo("Print Tests and Quizzes");
    await phone.tapWhenStill("Print Tests and Quizzes");
    await phone.tapWhenStill("Print a New Test");
    await until("the test", () => contest.state.prints.length === 1);
    const [{ id }] = contest.state.prints;
    const code = id.slice(0, 5).toUpperCase();
    // The app stores the PDFs once they are drawn, and never opens one by itself.
    await until("the PDFs", () => contest.state.printFiles[id]?.test);
    await sleep(1000);
    phone.shot("a new print");
    await phone.saveTree("a new print");
    await scrollTo(`Test, ${code}`);
    await phone.tapWhenStill(`Test, ${code}`);
    await phone.find(/^Print$/);
    await phone.find("Save to Files");
    await sleep(1000);
    phone.shot("share screen");
    await phone.saveTree("share screen");
    await phone.launch();
    await phone.tap("Tests");
    await scrollTo("Print Tests and Quizzes");
    await phone.tapWhenStill("Print Tests and Quizzes");
    await scrollTo(`Delete test ${code}`);
    await phone.tapWhenStill(`Delete test ${code}`);
    await phone.find("Delete this test and its PDFs?");
    await sleep(500);
    phone.shot("delete a print");
    await phone.tap("Delete");
    await until("deleting", () => contest.state.prints.length === 0);
    await phone.waitGone("Your Prints");
  });

  // Lying down, an iPad has other layouts, such as the topics in a list of their own.
  const lyingDown = async (run) => {
    const turn = async (orientation) => {
      if (!phone.isTablet()) return;
      await phone.call("POST", `${phone.session}/orientation`, { orientation });
      await sleep(1500);
    };
    await turn("LANDSCAPE");
    try {
      await run();
    } catch (error) {
      // The picture of a failure is taken after turning back.
      phone.shot("FAIL lying down");
      await phone.saveTree("FAIL lying down");
      throw error;
    } finally {
      await turn("PORTRAIT");
    }
  };

  await check("a section goes back to its top", () =>
    lyingDown(async () => {
      await phone.tap("Concepts");
      await sleep(800);
      const placeOf = async () => {
        const all = await phone.elements();
        return all.find((x) => x.label === "Place Value & Rounding")?.y;
      };
      if (!phone.isTablet()) await phone.tap(/^Arithmetic/);
      await sleep(800);
      const before = await placeOf();
      await phone.scroll();
      await sleep(800);
      const scrolled = await placeOf();
      expect(before !== scrolled, "the page didn't scroll");
      await phone.tap("Learn");
      await sleep(1500);
      phone.shot("back at the top");
      const after = await placeOf();
      expect(after === before, `it was at ${before} and is at ${after}`);
    }),
  );

  await check("the keyboard doesn't cover the tutor's box", () =>
    lyingDown(async () => {
      await phone.tap("Tutor");
      await phone.find("What are you working on?");
      await sleep(800);
      const boxIn = (all) => all.find(({ type }) => type === "TextView");
      await phone.tapElement(boxIn(await phone.elements()));
      await phone.waitUntil("the box above the keyboard", (all) => {
        const keys = all.filter(({ type }) => type === "Key");
        const box = boxIn(all);
        // The driver doesn't turn the keyboard with the iPad: there its x counts from the bottom.
        const { height } = all[0];
        const tops = keys.map((key) =>
          phone.isTablet() ? height - key.x - key.width : key.y,
        );
        return (
          box && keys.length > 0 && box.y + box.height <= Math.min(...tops)
        );
      });
      await sleep(800);
      phone.shot("tutor with the keyboard");
    }),
  );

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
    // The parent's yes from signing up is for the tutor too.
    await phone.find("What are you working on?");
    await sleep(800);
    phone.shot("tutor without a chat");
    await phone.saveTree("tutor without a chat");

    await phone.tap("Add a photo");
    await phone.find("Take a Photo");
    await sleep(800);
    phone.shot("tutor asks where the photo is");
    await phone.tap("Choose a Photo");
    // `ios.yml` put `problem.jpg` there. iOS names each photo by the date in its file.
    await sleep(3000);
    phone.shot("choosing a photo");
    await phone.saveTree("choosing a photo");
    const photo = /^Photo, .*December 0?1\b/;
    await phone.tapWhenStill(photo);
    // On a busy Mac iOS can still be loading its photos, and then ignores a tap.
    await sleep(5000);
    if ((await phone.elements()).some(({ label }) => photo.test(label)))
      await phone.tapWhenStill(photo);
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
    // On a wide iPad only the bar of sections is above the chat.
    const isWide = !(await hasNow("Math Tutor"));
    const above = await phone.find(isWide ? "Compete" : "Math Tutor");
    expect(photoTop > bottomOf(above), "the photo is scrolled away");
    await phone.saveTree("tutor answers a photo");
    const { width, height, isPrivate } = sentPhoto();
    console.log(`      sent ${JSON.stringify(sentPhoto())}`);
    // The file itself lies on its side.
    expect(
      width === 1600 && height === 1200,
      "the photo isn't upright, or has another size",
    );
    expect(!isPrivate, "the photo says where it was taken");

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

    // A clear background must turn white, or black words on it can't be read.
    const textBox = (await phone.elements()).find(
      ({ type }) => type === "TextView",
    );
    await phone.tapElement(textBox);
    await sleep(1500);
    await phone.paste(
      textBox,
      fs.readFileSync(path.join(__dirname, "clear.png")),
      "image",
    );
    await phone.find("Remove the photo");
    await sleep(800);
    phone.shot("tutor with a pasted picture");
    await phone.tap("Remove the photo");
    await phone.waitGone("Remove the photo");

    // The answer never arrives, but the server has it.
    tutor.state.loseNextAnswer = true;
    await phone.paste(textBox, "6", "plaintext");
    await phone.waitUntil("the pasted text", (elements) =>
      elements.some(({ type, value }) => type === "TextView" && value === "6"),
    );
    await phone.tap("Send");
    await phone.find(/how long is the rectangle/);
    expect(
      tutor.state.chats[0].messages.length === 6,
      "the app sent a message twice",
    );

    // What was answered doesn't come back into the box.
    await phone.waitUntil("an empty box", (elements) => {
      const box = elements.find(({ type }) => type === "TextView");
      return box && !/^6/.test(box.value ?? "");
    });

    await write("is 91 prime");
    await phone.tap("Send");
    await phone.find("Start a New Chat");
    await sleep(1000);
    phone.shot("tutor asks for a new chat");
    await phone.tap("Start a New Chat");
    await until("the new chat", () => tutor.state.chats.length === 2);
    expect(
      tutor.state.chats[0].messages[0].text.toLowerCase() === "is 91 prime",
      `the new chat began with "${tutor.state.chats[0].messages[0].text}"`,
    );
    await phone.waitGone("Start a New Chat");
    await phone.find(tutor.RECTANGLE.about);

    // On a wide iPad they stand beside the chat.
    const older = "Area of a rectangle";
    if (!isWide) {
      for (const from of [0.02, 0.3]) {
        await phone.swipeAcross(from, from + 0.5);
        await phone.find(older);
        await sleep(800);
        phone.shot(`past chats after a swipe from ${from}`);
        await phone.swipeAcross(0.7, 0.1);
        await phone.waitGone(older);
      }
      // Only the left part of the page opens it.
      await phone.swipeAcross(0.55, 0.95);
      await sleep(1000);
      expect(!(await hasNow(older)), "a swipe on the right opened past chats");
      await phone.tap("Past Chats");
    }
    await phone.find(older);
    await sleep(800);
    phone.shot("past chats");
    await phone.tap(older);
    await phone.find("Start a New Chat");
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
    await phone.tapFirst("Start: General Math Test");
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
    await phone.find("The Whole Test");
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
    await phone.find("Quiz");
    for (let i = 0; i < 4; i++) {
      await sleep(1000);
      phone.shot(`Absolute Value page ${i + 1}`);
      await phone.scroll();
    }
    for (let i = 0; i < 5; i++) await phone.scroll(-0.6);
    // On the iPad this one was once wider than its box, and the answer covered
    // its second line.
    const [first, ...rest] = await backend.getProblems(
      "absolute_value",
      UNTIMED_TOTAL,
    );
    state.nextProblems = [
      { ...first, question: "What is $|3 - 9| - |1 - 24|$?" },
      ...rest,
    ];
    await startQuiz("Quiz", UNTIMED_TOTAL);
    for (let number = 1; number <= 6; number++) {
      await phone.find(`${number} of ${UNTIMED_TOTAL}`);
      await sleep(700);
      phone.shot(`Absolute Value question ${number}`);
      await phone.tap(/^(Enter|Skip)$/);
    }
  });

  await check("delete the account with a parent's code", async () => {
    state.parentEmail = "parent@example.com";
    const before = state.accountsDeleted;
    await phone.tap("Account");
    await scrollTo("Delete Account");
    await phone.tap("Delete Account");
    await phone.find("Delete Account?");
    phone.shot("delete with a code");
    await phone.tap("Email the Code");
    await phone.fillBox("Code", contest.CODE);
    phone.shot("code to delete the account");
    // Closes the keyboard.
    await phone.tap("Check the Parent’s Email");
    await sleep(800);
    await phone.tap("Delete Account");
    await phone.find(HOME);
    expect(state.accountsDeleted === before + 1, "the account wasn't deleted");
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
    // goes back by itself. That can take less time than the first look at the
    // screen, so don't wait for one.
    phone.start();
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
