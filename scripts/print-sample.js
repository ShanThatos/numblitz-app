// Writes one of the free samples of /teachers, lib/print/samples/*.json, from a test that a member
// made for that. The samples are the same for everyone, and their solutions don't follow later
// corrections of a trick, so make them again after a large change.
//
//   POST /contest/prints  { "subject": "math", "level": "elementary" }   makes a test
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

const write = async (source) => {
  const { id, subject, level, created_at, questions, solutions } = JSON.parse(
    fs.readFileSync(source, "utf8"),
  );
  if (questions.length !== LENGTHS[subject] || !solutions)
    throw new Error("this is not a whole test with its solutions");
  if (questions.some(({ made }) => made))
    throw new Error("the numbers of a trick don't belong in a sample");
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
  const file = path.join(
    __dirname,
    "../lib/print/samples",
    FILES[subject][level],
  );
  const text = await prettier.format(JSON.stringify(sample), {
    parser: "json",
  });
  fs.writeFileSync(file, text);
  const solved = solutions.filter((x) => x?.length).length;
  console.log(`${file}: ${solved} of ${questions.length} have solutions`);
};

write(process.argv[2]).catch((error) => {
  console.error(error.message);
  process.exit(1);
});
