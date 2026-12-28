// Writes one of the free samples of /teachers, lib/print/samples/*.json, from a test that a member
// made for that. The samples are the same for everyone, and their solutions don't follow later
// corrections of a trick, so make them again after a large change.
//
//   POST /contest/prints  { "subject": "math", "level": "elementary" }   makes a test
//   POST /contest/prints  { "topics": [{ "name": "squares", "count": 5 }] }   makes a custom quiz
//   GET  /contest/prints?id=…                                            gives it with its solutions
//   node scripts/print-sample.js answer.json                             writes the sample
//
// The function never asks a question of a contest in it whose results aren't out. Read the whole
// PDF before a release, and put the number that this prints into tests/print.test.ts.
const fs = require("node:fs");
const path = require("node:path");
const prettier = require("prettier");

const FILES = {
  number_sense: { elementary: "elementary.json", middle: "middle.json" },
  math: { elementary: "elementary-math.json", middle: "math.json" },
};
const LENGTHS = { number_sense: 80, math: 50 };

const FOLDER = path.join(__dirname, "../lib/print/samples");

const save = async (name, sample) => {
  const file = path.join(FOLDER, name);
  const text = await prettier.format(JSON.stringify(sample), {
    parser: "json",
  });
  fs.writeFileSync(file, text);
  return file;
};

/** From the public views, with the settings in `.env`. */
const fetchRows = async (query) => {
  const {
    EXPO_PUBLIC_SUPABASE_API_URL: url,
    EXPO_PUBLIC_SUPABASE_API_KEY: key,
  } = process.env;
  const response = await fetch(`${url}/rest/v1/${query}`, {
    headers: { apikey: key },
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
};

/** A custom quiz, with the explanations of its topics as they are now. */
const writeQuiz = async ({ id, solutions: _, steps: __, ...quiz }) => {
  process.loadEnvFile(path.join(__dirname, "../.env"));
  const names = quiz.topics.map(({ name }) => name);
  const [tricks, families] = await Promise.all([
    fetchRows(
      `tricks_view?select=name,category_name,title,family,lesson&name=in.(${names.join()})`,
    ),
    fetchRows("trick_families?select=name,tab"),
  ]);
  const topics = tricks.map(({ family, ...trick }) => ({
    ...trick,
    tab: families.find(({ name }) => name === family).tab,
  }));
  const sample = { quiz: { id: id.slice(0, 5), ...quiz }, topics };
  console.log(await save("quiz.json", sample));
};

const write = async (source) => {
  const answer = JSON.parse(fs.readFileSync(source, "utf8"));
  const { id, subject, level, created_at, questions, solutions } = answer;
  if (questions.some(({ made }) => made))
    throw new Error("the numbers of a trick don't belong in a sample");
  if (subject === "worksheet") return writeQuiz(answer);
  if (questions.length !== LENGTHS[subject] || !solutions)
    throw new Error("this is not a whole test with its solutions");
  // `steps` in the answer is for older websites, and the app reads only `solutions`.
  const sample = {
    // Its code on paper is the start of the id. The rest would only name a row in the database.
    id: id.slice(0, 5),
    subject,
    level,
    created_at,
    questions,
    solutions,
  };
  const file = await save(FILES[subject][level], sample);
  const solved = solutions.filter((x) => x?.length).length;
  console.log(`${file}: ${solved} of ${questions.length} have solutions`);
};

write(process.argv[2]).catch((error) => {
  console.error(error.message);
  process.exit(1);
});
