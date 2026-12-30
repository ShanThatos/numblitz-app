// Competitions and practice tests for the app under test, in the shapes that
// the function `contest` in numblitz-server gives. The student is made up.
const crypto = require("node:crypto");

const { ANGLES, BAR_GRAPH, CLOCK } = require("./figures");

const HOUR = 3600_000;
const CODE = "123456";
const POINTS = {
  number_sense: { right: 5, wrong: -4, skipped: -4 },
  math: { right: 5, wrong: -2, skipped: 0 },
};
const MINUTES = { number_sense: 10, math: 40 };

const choice = (question, choices, answer) => ({
  name: "warmup",
  question,
  choices,
  answer,
  format: "multiplechoice",
  units: "",
  rtl: false,
  any_form: false,
});

const TRIANGLE = {
  about: "A triangle with a base of $13$ and a height of $6$.",
  items: [
    {
      type: "outline",
      points: [
        [0, 0],
        [13, 0],
        [4, 6],
      ],
    },
    {
      type: "line",
      points: [
        [4, 6],
        [4, 0],
      ],
      look: "dashed",
    },
    {
      type: "corner",
      points: [
        [4, 6],
        [4, 0],
        [13, 0],
      ],
    },
    {
      type: "side",
      points: [
        [0, 0],
        [13, 0],
      ],
      text: "$13$",
    },
    { type: "text", at: [5, 2.2], text: "$6$" },
  ],
};

// Made up for this file, with choices of every width. No choice is used twice,
// so that each can be found by its name.
const MATH_QUESTIONS = [
  choice(
    "What is $15\\%$ of $80$?",
    ["$8$", "$10$", "$12$", "$14$", "$16$"],
    "C",
  ),
  choice(
    "A shirt costs $\\$24$ after a $20\\%$ discount. What did it cost before?",
    ["$\\$28.80$", "$\\$29$", "$\\$30$", "$\\$32$", "$\\$44$"],
    "C",
  ),
  choice(
    "What is $\\frac{2}{3} + \\frac{1}{4}$?",
    [
      "$\\frac{3}{7}$",
      "$\\frac{11}{12}$",
      "$\\frac{5}{12}$",
      "$\\frac{7}{12}$",
      "$\\frac{1}{6}$",
    ],
    "B",
  ),
  choice(
    "Solve $3x - 7 = 20$.",
    ["$x = 3$", "$x = 9$", "$x = 27$", "$x = 81$", "$x = 5$"],
    "B",
  ),
  choice(
    "Which of these is always true for two odd numbers?",
    [
      "Their sum is odd",
      "Their product is even",
      "Their sum is even",
      "Their difference is odd",
      "Their product is a square",
    ],
    "C",
  ),
  {
    ...choice(
      "What is the area of this triangle?",
      ["$19$", "$36$", "$39$", "$42$", "$78$"],
      "C",
    ),
    figure: TRIANGLE,
  },
];

// Signs that the app draws in its own way: bars, roots and a line to write on.
// Then drawings.
const ELEMENTARY_MATH_QUESTIONS = [
  choice(
    "What is $|3 - 11| + |4 - 9|$?",
    ["$3$", "$8$", "$13$", "$15$", "$27$"],
    "C",
  ),
  choice(
    "What number belongs on the line? $2,\\ 5,\\ \\underline{\\qquad},\\ 11,\\ 14$",
    ["$6$", "$8$", "$9$", "$10$", "$12$"],
    "B",
  ),
  choice(
    "What is $\\sqrt[3]{64} + \\sqrt{49}$?",
    ["$11$", "$14$", "$16$", "$20$", "$32$"],
    "A",
  ),
  choice(
    "Which is the same as $\\left|\\frac{1}{4} - \\frac{3}{4}\\right|$?",
    [
      "$\\frac{1}{8}$",
      "$\\frac{1}{3}$",
      "$\\frac{1}{2}$",
      "$\\frac{3}{8}$",
      "$\\left|-\\frac{3}{4}\\right|$",
    ],
    "C",
  ),
  {
    ...choice(
      "How many goals did all three make?",
      ["$5$", "$7$", "$10$", "$12$", "$18$"],
      "C",
    ),
    figure: BAR_GRAPH,
  },
  {
    ...choice(
      "What time does this clock show?",
      ["$2:02$", "$2:10$", "$2:20$", "$3:10$", "$10:02$"],
      "B",
    ),
    figure: CLOCK,
  },
  {
    ...choice(
      "How big is the angle next to this one on a straight line?",
      [
        "$40^\\circ$",
        "$50^\\circ$",
        "$100^\\circ$",
        "$130^\\circ$",
        "$140^\\circ$",
      ],
      "D",
    ),
    figure: ANGLES,
  },
];

// What the server gives for a new one is one of our free samples.
const SAMPLES = {
  number_sense: {
    elementary: require("../../lib/print/samples/elementary.json"),
    middle: require("../../lib/print/samples/middle.json"),
  },
  math: {
    elementary: require("../../lib/print/samples/elementary-math.json"),
    middle: require("../../lib/print/samples/math.json"),
  },
};
const { quiz: QUIZ } = require("../../lib/print/samples/quiz.json");

const makePrint = ({ subject, level, topics, shuffled }) => ({
  ...(topics ? { ...QUIZ, topics, shuffled } : SAMPLES[subject][level]),
  id: crypto.randomUUID(),
  created_at: new Date().toISOString(),
});

const state = {
  // Newest last, and the files that the app stored for them.
  prints: [],
  printFiles: {},
  // Whom we asked for the parent's yes, and whether it came.
  parent: null,
  hasAgreed: false,
  // Set by saving the name and grade after the yes, as in the real one.
  student: null,
  member: false,
  areResultsOut: false,
  numberSense: [],
  // By id.
  entries: {},
};

const contests = () => {
  const now = Date.now();
  const at = (hours) => new Date(now + hours * HOUR).toISOString();
  const early = state.areResultsOut ? -9 : 0;
  return [
    ["number_sense", "elementary", "aaaaaaaa-0000-4000-8000-000000000001"],
    ["number_sense", "middle", "aaaaaaaa-0000-4000-8000-000000000002"],
    ["math", "middle", "aaaaaaaa-0000-4000-8000-000000000003"],
    ["math", "elementary", "aaaaaaaa-0000-4000-8000-000000000004"],
  ].map(([subject, level, id]) => {
    const entry = Object.values(state.entries).find((x) => x.contest === id);
    const suits =
      !!state.student && (level === "middle") === state.student.grade > 5;
    return {
      id,
      title: "Competition",
      subject,
      level,
      questions: questionsFor(subject).length,
      minutes: MINUTES[subject],
      opens_at: at(early - 1),
      closes_at: at(early + 3),
      results_at: at(early + 5),
      members_only: false,
      suits,
      entry: entry
        ? {
            id: entry.id,
            finished: entry.isFinished,
            score: entry.isFinished ? grade(entry).score : null,
          }
        : null,
    };
  });
};

const questionsFor = (subject) =>
  subject === "number_sense"
    ? state.numberSense
    : state.student?.grade < 6
      ? ELEMENTARY_MATH_QUESTIONS
      : MATH_QUESTIONS;

const grade = ({ subject, questions, answers }) => {
  const reached = answers.findLastIndex((answer) => !!answer) + 1;
  const marks = questions.map(({ answer }, i) =>
    i >= reached
      ? "not reached"
      : !answers[i]
        ? "skipped"
        : answers[i] === answer
          ? "right"
          : "wrong",
  );
  const count = (mark) => marks.filter((x) => x === mark).length;
  const points = POINTS[subject];
  return {
    marks,
    reached,
    right: count("right"),
    missed: count("wrong") + count("skipped"),
    score: ["right", "wrong", "skipped"].reduce(
      (sum, mark) => sum + count(mark) * points[mark],
      0,
    ),
  };
};

// Goes on with a test that was started, as the real one does.
const start = (contest, subject) => {
  let entry = Object.values(state.entries).find(
    (x) => x.contest === contest && x.subject === subject && !x.isFinished,
  );
  if (!entry) {
    entry = {
      id: crypto.randomUUID(),
      contest,
      subject,
      questions: questionsFor(subject),
      answers: [],
      seconds: [],
      startedAt: Date.now(),
      isFinished: false,
    };
    state.entries[entry.id] = entry;
  }
  return {
    entry: entry.id,
    milliseconds_left: entry.startedAt + MINUTES[subject] * 60_000 - Date.now(),
    answers: entry.answers,
    seconds: entry.seconds,
    points: POINTS[subject],
    questions: entry.questions.map(
      ({ name: _, answer: __, exact, ...question }) => ({
        ...question,
        estimate: exact !== undefined,
      }),
    ),
  };
};

const save = ({ entry: id, changes, seconds = [] }) => {
  const entry = state.entries[id];
  entry.seconds = seconds;
  for (const [index, answer] of Object.entries(changes)) {
    // Number sense is written with a pen.
    if (entry.subject === "math" || !entry.answers[index])
      entry.answers[index] = answer;
  }
  entry.answers = Array.from(entry.answers, (answer) => answer ?? "");
  return entry;
};

// `getSolutions` asks the real server how to work out a problem.
const review = async (entry, getSolutions) => {
  const isOut = !entry.contest || state.areResultsOut;
  const { score, ...rest } = grade(entry);
  const early = {
    contest: entry.contest,
    title: entry.contest ? "Competition" : "Practice Test",
    results_at: new Date(Date.now() + 5 * HOUR).toISOString(),
    score,
    points: POINTS[entry.subject],
  };
  if (!isOut) return { ...early, out: false };
  return {
    ...early,
    out: true,
    ...rest,
    tricks: entry.questions.map(({ name }) => name),
    questions: entry.questions,
    answers: entry.answers,
    time: Math.round((entry.finishedAt - entry.startedAt) / 1000),
    seconds: entry.seconds,
    solutions: await Promise.all(entry.questions.map(getSolutions)),
  };
};

const progress = () => {
  if (!state.member || !state.student) return { member: false };
  const practiceOf = (subject) => {
    const own = Object.values(state.entries).filter(
      (x) => !x.contest && x.subject === subject,
    );
    return {
      questions: questionsFor(subject).length,
      minutes: MINUTES[subject],
      running: own.some((x) => !x.isFinished),
      tests: own
        .filter((x) => x.isFinished)
        .map((x) => ({
          entry: x.id,
          started_at: new Date(x.startedAt).toISOString(),
          score: grade(x).score,
        })),
      older: [40, 65, 55].map((score, i) => ({
        taken_at: new Date(Date.now() - (9 - i) * 24 * HOUR).toISOString(),
        score,
      })),
    };
  };
  const pastOf = (subject) =>
    Object.values(state.entries)
      .filter((x) => x.contest && x.subject === subject)
      .map((x) => ({
        entry: x.id,
        opens_at: new Date(x.startedAt).toISOString(),
        score: grade(x).score,
      }));
  return {
    member: true,
    name: state.student.name,
    to_fix: [{ trick: "comparing_fractions" }, { trick: "roman_numerals" }],
    tests: pastOf("number_sense"),
    math_tests: pastOf("math"),
    practice: practiceOf("number_sense"),
    math_practice: practiceOf("math"),
  };
};

/** Answers a request below /functions/v1/contest, or gives null. */
const handle = async (
  route,
  { params, body, signedIn, token, getSolutions },
) => {
  if (route === "GET ") {
    const all = contests();
    const student = signedIn ? state.student : null;
    const listed = (isMath) =>
      all.filter(({ subject }) => (subject === "math") === isMath);
    return {
      json: {
        member: signedIn && state.member,
        free_until: signedIn && state.member ? freeUntil() : null,
        open: !state.areResultsOut,
        student,
        contests: listed(false),
        math_contests: listed(true),
      },
    };
  }
  if (route === "POST /code") return { json: { id: "code-1" } };
  if (route === "POST /enter") {
    if (body.code !== CODE)
      return { status: 422, json: { detail: "This code isn't right" } };
    return {
      json: {
        token: signedIn ? null : token,
        student: state.student?.name ?? null,
      },
    };
  }
  if (!signedIn) return null;

  const entry = state.entries[body?.entry ?? params.get("entry")];
  switch (route) {
    case "GET /progress":
      return { json: progress() };
    case "GET /prints": {
      const id = params.get("id");
      if (id && params.get("file"))
        return {
          json: { pdf: state.printFiles[id]?.[params.get("file")] ?? null },
        };
      if (id) return { json: state.prints.find((x) => x.id === id) };
      const isQuiz = (x) => x.subject === "worksheet";
      const summaries = state.prints.map(
        ({ questions, solutions: _, ...x }) => ({
          ...x,
          length: questions.length,
        }),
      );
      return {
        json: {
          tests: summaries.filter((x) => !isQuiz(x)),
          worksheets: summaries.filter(isQuiz),
          locked: !state.member,
        },
      };
    }
    case "POST /prints": {
      const print = makePrint(body);
      state.prints.push(print);
      return { json: print };
    }
    case "POST /prints/files":
      state.printFiles[body.id] = body.files;
      return { json: {} };
    case "POST /prints/delete":
      state.prints = state.prints.filter((x) => x.id !== body.id);
      return { json: {} };
    case "GET /parent":
      return {
        json: state.hasAgreed
          ? { state: "agreed", email: state.parent, waits: false }
          : state.parent
            ? {
                state: "asked",
                email: state.parent,
                waits: true,
                id: "parent-1",
                needs_code: true,
              }
            : { state: "none", email: null, waits: true },
      };
    case "POST /parent/ask":
      state.parent = body.email;
      return { json: { id: "parent-1", needs_code: true } };
    case "POST /parent/enter":
      if (body.code !== CODE)
        return { status: 422, json: { detail: "This code isn't right" } };
      state.hasAgreed = true;
      return { json: { agreed: true } };
    case "POST /student":
      if (!state.hasAgreed)
        return { status: 403, json: { detail: "First a parent has to agree" } };
      state.student = { name: body.name, grade: body.grade };
      return { json: { name: body.name, grade: body.grade } };
    case "POST /start": {
      const contest = contests().find(({ id }) => id === body.contest);
      return { json: start(contest.id, contest.subject) };
    }
    case "POST /practice":
      return { json: start(null, body.subject ?? "number_sense") };
    case "POST /save":
      save(body);
      return { json: { saved: true } };
    case "POST /finish":
      Object.assign(save(body), { isFinished: true, finishedAt: Date.now() });
      return { json: { finished: true } };
    case "GET /review":
      return { json: await review(entry, getSolutions) };
    case "GET /ranking": {
      const contest = contests().find(({ id }) => id === params.get("contest"));
      const own = Object.values(state.entries).find(
        (x) => x.contest === contest.id,
      );
      const { score, missed } = grade(own);
      return {
        json: {
          title: contest.title,
          subject: contest.subject,
          level: contest.level,
          entries: [
            { name: "Noah T.", grade: 7, score: score + 10, missed: 1 },
            { name: "Maya T.", grade: 6, score, missed, you: true },
            { name: "Ava R.", grade: 6, score: score - 15, missed: 5 },
          ].map((x) => ({ you: false, ...x })),
        },
      };
    }
  }
  return null;
};

const freeUntil = () => new Date(Date.now() + 60 * 24 * HOUR).toISOString();

module.exports = {
  state,
  handle,
  grade,
  freeUntil,
  CODE,
  MATH_QUESTIONS,
  ELEMENTARY_MATH_QUESTIONS,
};
