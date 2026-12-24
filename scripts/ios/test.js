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
    await phone.find("Dashboard");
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

const tab = (name) => phone.tap(new RegExp(`^${name}, tab,`));

// The back arrow has no words, so press where it is: left of the page title.
const back = async (title) => {
  const { x, y, height } = await phone.find(title);
  await phone.tapAt(x - 25, y + height / 2);
};

const search = async (text) => {
  const box = (elements) => elements.find(({ type }) => type === "TextField");
  await phone.waitUntil("the search box", box);
  await phone.tapElement(box(await phone.elements()));
  await sleep(1000);
  await phone.type(text);
  await phone.waitUntil(
    `"${text}" in the search box`,
    (elements) => box(elements)?.value === text,
  );
};

const openTrick = async (words, title) => {
  await search(words);
  await phone.find(title);
  await sleep(1500);
  phone.shot("search results");
  await phone.saveTree("search results");
  await phone.tapWhenStill(title);
  await phone.find("Practice");
  await phone.waitGone("Dashboard");
  await phone.find(title);
};

const startQuiz = async () => {
  const before = state.quizzes.length;
  // The button sits above the tab with the same word.
  const buttons = (await phone.elements()).filter(
    (x) => x.label === "Practice" && phone.isOnScreen(x),
  );
  buttons.sort((a, b) => b.width - a.width);
  await phone.tapElement(buttons[0]);
  await phone.find(/20 questions/);
  while (state.quizzes.length === before) await sleep(200);
  await sleep(1500);
  expect(
    state.quizzes.length === before + 1,
    `the quiz asked for problems ${state.quizzes.length - before} times`,
  );
  phone.shot("quiz ready");
  await phone.tap("Start");
  return state.quizzes.at(-1).problems;
};

const pressKeys = async (keys) => {
  const elements = await phone.elements();
  const key = (label) => {
    // The question can hold the same digit, so take the lowest one.
    const found = elements
      .filter((x) => x.label === label && phone.isOnScreen(x))
      .sort((a, b) => b.y + b.height / 2 - (a.y + a.height / 2))[0];
    expect(found, `no ${label} key`);
    return { x: found.x + found.width / 2, y: found.y + found.height / 2 };
  };
  for (const label of keys) {
    // The "next box" key has only a picture. It is right of 0 and below 9.
    const { x, y } =
      label === "next" ? { x: key("9").x, y: key("0").y } : key(label);
    await phone.tapAt(x, y);
  }
};

const keysFor = (answer) => {
  const text = answer.replace(/^\$|\$$/g, "");
  const parts = text
    .replace("-", "")
    .replace(/\\frac\{(.+)\}\{(.+)\}/, " $1 $2")
    .trim()
    .split(" ");
  return [
    ...(text.startsWith("-") ? ["+/−"] : []),
    ...parts.flatMap((part, index) => [...(index ? ["next"] : []), ...part]),
  ];
};

const pressChoice = async (letter, count) => {
  // Choices are boxes as wide as the screen, below the Submit button.
  let boxes = [];
  await phone.waitUntil(`all ${count} choices`, (elements) => {
    const submit = phone.pick(elements, "Submit");
    boxes = elements
      .filter(
        (x) =>
          submit &&
          x.label.includes("scroll bar") &&
          x.y > submit.y + submit.height &&
          x.width > phone.screen.width * 0.9 &&
          x.height > 40,
      )
      .sort((a, b) => a.y - b.y);
    return boxes.length === count;
  });
  await phone.tapElement(boxes["ABCDEFG".indexOf(letter)]);
};

// Answers every question. `mistakes` holds the question numbers to get wrong,
// and `blanks` the ones to leave empty.
const answerAll = async (problems, { mistakes = [], blanks = [], name }) => {
  const pictured = new Set();
  for (const [index, problem] of problems.entries()) {
    const number = index + 1;
    await phone.find(`${number}/${TOTAL}`);
    if (!blanks.includes(number)) {
      const wrong = mistakes.includes(number);
      if (problem.format === "multiplechoice") {
        await sleep(500);
        const letter = wrong
          ? [..."AB"].find((x) => x !== problem.answer)
          : problem.answer;
        await pressChoice(letter, problem.choices.length);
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
    await phone.tap("Submit");
  }
  await phone.find("Quiz Results");
};

const expectResult = async (correct) => {
  await phone.find(`${((correct * 100) / TOTAL).toFixed(0)}%`);
  await phone.find(`${correct}/${TOTAL}`);
};

// The number of the last question must come into view above the buttons.
const expectListEnd = async (button) => {
  for (let tries = 0; tries < 6; tries++) {
    const elements = await phone.elements();
    const buttons = phone.pick(elements, button);
    const last = elements.find(
      ({ label, x, y, height }) =>
        label === String(TOTAL) &&
        x < phone.screen.width * 0.2 &&
        y + height <= buttons.y,
    );
    if (last) return;
    await phone.scroll();
  }
  throw new Error("the end of the list of questions is cut off");
};

const signIn = async () => {
  await phone.tap("Sign in with Google");
  await phone.tap("Continue");
  await phone.find("Trick of the Day");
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

  await check("home page, signed out", async () => {
    await phone.find("Sign in with Google");
    await phone.find("Sign in with Apple");
    await sleep(1000);
    phone.shot("home signed out");
    const title = await phone.find("Dashboard");
    expect(
      phone.isTablet() || title.y > 50,
      "the page title is behind the camera and clock",
    );
    await phone.saveTree("home signed out");
  });

  state.delay = 15_000;
  await check("placeholders while tricks load", async () => {
    await tab("Practice");
    await phone.find("Categories");
    phone.shot("placeholders");
    state.delay = 0;
    await phone.find(/Multiplying by X/);
  });
  state.delay = 0;

  await check("browse to a trick and back", async () => {
    await tab("Practice");
    await phone.find("Categories");
    await phone.find(/Multiplying by X/);
    await sleep(1500);
    phone.shot("categories");
    await phone.tap(/Multiplying by X/);
    await phone.find(/Multiplying by 11/);
    await sleep(1000);
    phone.shot("category");
    await search("25");
    await sleep(1500);
    phone.shot("category search");
    const card = await phone.find(/^Multiplying by 25/);
    expect(card.height > 40, "the search results are squashed");
    await phone.tapWhenStill(/Multiplying by 25/);
    await phone.find("Multiplying by 25");
    await sleep(4000);
    phone.shot("trick page");
    await phone.saveTree("trick page");
    await phone.scroll();
    phone.shot("trick page scrolled");
    await phone.scroll(-0.6);
    await back("Multiplying by 25");
    await phone.find(/Multiplying by X/);
    await back(/Multiplying by X/);
    await phone.find("Categories");
  });

  await check("quiz with every answer right", async () => {
    await openTrick("by 11", /^Multiplying by 11\b/);
    await sleep(2500);
    phone.shot("trick from search");
    const problems = await startQuiz();
    await phone.find(`1/${TOTAL}`);
    await phone.saveTree("quiz page");
    await answerAll(problems, { name: "quiz" });
    await sleep(1500);
    phone.shot("results all right");
    await expectResult(TOTAL);
    await phone.tap("Save");
    await phone.find("Sign in!");
    phone.shot("save signed out");
    await phone.tap("Ok");
    await phone.waitGone("Sign in!");
    await phone.tap("Retry");
    await phone.find(/20 questions/);
    await phone.tap("Go Back");
    await phone.find(/Multiplying by 11/);
    await tab("Home");
    await phone.find("Dashboard");
  });

  await check("leave a quiz early", async () => {
    await openTrick("by 11", /^Multiplying by 11\b/);
    const problems = await startQuiz();
    await phone.find(`1/${TOTAL}`);
    await pressKeys(keysFor(problems[0].answer));
    await phone.tap("Submit");
    await phone.find(`2/${TOTAL}`);
    await phone.tap("Exit");
    await phone.waitGone("Submit");
    await sleep(800);
    phone.shot("after leaving a quiz");
    await tab("Home");
    await phone.find("Dashboard");
  });

  await check("sign in", async () => {
    await phone.tap("Sign in with Google");
    await phone.find("Continue");
    phone.shot("sign in question");
    await phone.tap("Continue");
    await phone.find("Trick of the Day");
    await sleep(1500);
    phone.shot("home signed in");
  });

  await check("quiz with mistakes, saved at the second try", async () => {
    await phone.find("Trick of the Day");
    await openTrick("by 11", /^Multiplying by 11\b/);
    state.nextProblems = mixedQuiz;
    state.failNextSave = true;
    const problems = await startQuiz();
    const mistakes = [3, 13];
    const blanks = [6];
    await answerAll(problems, { mistakes, blanks, name: "mixed quiz" });
    await sleep(1500);
    phone.shot("results with mistakes");
    await expectResult(17);
    await phone.find(/could not be saved/);
    for (const part of [1, 2, 3]) {
      await phone.scroll();
      phone.shot(`results list ${part}`);
    }
    await expectListEnd("Try again");
    await phone.tap("Try again");
    await phone.find("Saved");
    phone.shot("saved");
    const [saved] = state.scores;
    expect(state.scores.length === 1, `${state.scores.length} scores saved`);
    expect(
      saved.result.score === 85 && saved.result.correct === 17,
      `saved ${saved.result.correct} right, ${saved.result.score}%`,
    );
    await phone.tap("Go Back");
    await phone.find("Your Top Scores:");
    await phone.find("85%");
    phone.shot("trick page with score");
  });

  await check("still signed in after a restart, with history", async () => {
    await phone.find("Trick of the Day");
    await phone.find("85%");
    await phone.find(/Multiplying by 11/);
    phone.shot("home with score");
    await tab("Profile");
    await phone.find("Welcome!");
    await phone.find("Test Learner");
    phone.shot("profile");
    await phone.tap(/^History/);
    await phone.find(/^85%, Multiplying by 11/);
    phone.shot("history");
    await phone.tap(/^85%, Multiplying by 11/);
    await phone.find(`17/${TOTAL}`);
    await sleep(2000);
    phone.shot("history quiz");
  });

  if (TIME_LIMIT) {
    await check("quiz that runs out of time", async () => {
      await openTrick("by 11", /^Multiplying by 11\b/);
      const problems = await startQuiz();
      for (const index of [0, 1]) {
        await phone.find(`${index + 1}/${TOTAL}`);
        await pressKeys(keysFor(problems[index].answer));
        await phone.tap("Submit");
      }
      await sleep(270_000);
      await phone.find("Quiz Results", 60_000);
      await sleep(1500);
      phone.shot("results out of time");
      await expectResult(2);
      await phone.find("5 mins");
    });
  }

  await check("log out and delete the account", async () => {
    await phone.find("Trick of the Day");
    await tab("Profile");
    await phone.tap(/^Account/);
    await phone.find("Delete Account");
    await sleep(800);
    phone.shot("account");
    await phone.tap("Logout");
    await phone.find("Sign in with Google");
    await signIn();
    await tab("Profile");
    await phone.tap(/^Account/);
    await phone.tap("Delete Account");
    await phone.find("Are you sure?");
    phone.shot("delete account question");
    await phone.tap("Cancel");
    await phone.waitGone("Are you sure?");
    expect(!state.accountsDeleted, "Cancel deleted the account");
    await phone.tap("Delete Account");
    await phone.find("Are you sure?");
    await sleep(5500);
    await phone.tap("Yes, delete my account");
    await phone.find("Sign in with Google");
    expect(state.accountsDeleted === 1, "the account was not deleted");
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
