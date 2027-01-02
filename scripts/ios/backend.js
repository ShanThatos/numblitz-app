// Stands between the app under test and the real services.
//
// Public reads (tricks, problems) pass through to production, so the app is
// tested with what customers get. Everything about an account is made up here:
// nothing in this file can write to production or read anyone's data.
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const contest = require("./contest");
const tutor = require("./tutor");

const env = require("../../eas.json").build.production.env;
const SUPABASE = env.EXPO_PUBLIC_SUPABASE_API_URL;
const KEY = env.EXPO_PUBLIC_SUPABASE_API_KEY;
const PORT = 4010;
const URL_BASE = `http://localhost:${PORT}`;

const CONTEST = "/functions/v1/contest";
const TUTOR = "/functions/v1/tutor";
const PUBLIC_READS = /^\/rest\/v1\/(tricks_view|trick_families)$/;

const LESSONS = path.join(__dirname, "../../build/update/lessons.json");
const lessons = JSON.parse(fs.readFileSync(LESSONS, "utf8"));

// So that the app is tried with this commit's explanations, before they are
// in the database.
const withOwnLesson = (row) =>
  row.lesson && lessons[row.name] ? { ...row, lesson: lessons[row.name] } : row;

const USER = {
  id: "00000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: "tester@example.com",
  created_at: "2026-01-15T12:00:00Z",
  app_metadata: { provider: "google", providers: ["google"] },
  user_metadata: {},
};

const base64 = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const EXPIRES = Math.floor(Date.now() / 1000) + 24 * 3600;
const TOKEN = [
  base64({ alg: "HS256", typ: "JWT" }),
  base64({ sub: USER.id, aud: USER.aud, role: USER.role, exp: EXPIRES }),
  base64("not a real signature"),
].join(".");

const state = {
  profile: null,
  scores: [],
  // Whether the next sign-in is the first one of its account.
  isNewAccount: true,
  // The best scores that the account took over from the device, by trick id.
  deviceScores: {},
  accountsDeleted: 0,
  // Every set of problems given to the app, newest last.
  quizzes: [],
  // Everything the app searched for.
  searches: [],
  // Set to a list of problems to give the app those for its next quiz.
  nextProblems: null,
  // Milliseconds to hold back lists of tricks, as a slow connection would.
  delay: 0,
  // Set to true to refuse the next score, as a bad connection would.
  failNextSave: false,
  oldestApp: null,
  // What Expo would answer when the app asks for a new version of its code:
  // nothing new, or what `makeUpdate` or `BACK_TO_BUILT_IN` gives.
  update: null,
  // The versions of the code that the app says it runs and was built with.
  runningUpdate: null,
  builtInUpdate: null,
  // Whether the app may sell the membership, and Apple's number of what it sold.
  sells: false,
  purchase: null,
  // With one, deleting the account takes a code from there.
  parentEmail: null,
  // What people wrote to us.
  feedback: [],
  // Requests the app made that this file does not know.
  unknown: [],
};

const reset = () => {
  state.profile = {
    id: USER.id,
    full_name: null,
    avatar_url: null,
    grade: null,
  };
  state.scores = [];
  state.deviceScores = {};
};
reset();

const real = (path, options = {}) =>
  fetch(SUPABASE + path, {
    ...options,
    headers: {
      apikey: KEY,
      "content-type": "application/json",
      ...options.headers,
    },
    signal: AbortSignal.timeout(30_000),
  });

const realJson = async (path, options) => {
  const response = await real(path, options);
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${path}`);
  return response.json();
};

/** The drawers of Learn and their pages, in the order of the app. */
const learnPages = async () => ({
  tricks: await realJson(
    "/rest/v1/tricks_view?select=name,title,family,elementary&order=order",
  ),
  families: await realJson(
    "/rest/v1/trick_families?select=name,display_name,tab&order=order",
  ),
});

const fromProblemServer = async (path, options) => {
  const server = await realJson("/rest/v1/rpc/get_numblitz_server", {
    method: "POST",
    body: "{}",
  });
  return fetch(server.replace(/\/$/, "") + path, {
    ...options,
    signal: AbortSignal.timeout(30_000),
  });
};

const getProblems = async (trick, amount) => {
  const response = await fromProblemServer(
    `/generate/model/${trick}?amount=${amount}`,
  );
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${trick}`);
  return (await response.json()).problems;
};

const getSolutions = async (problem) => {
  const response = await fromProblemServer("/steps", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ trick: problem.name, problems: [problem] }),
  });
  return response.ok ? ((await response.json()).solutions?.[0] ?? null) : null;
};

// The parts of the database that belong to one account.
const accountRows = (table, params) => {
  const equals = (name) => params.get(name)?.replace(/^eq\./, "");
  switch (table) {
    case "profiles":
      return [state.profile];
    case "scores":
      return state.scores
        .filter((row) => !equals("id") || String(row.id) === equals("id"))
        .map((row) => ({ ...row, score: row.result.score }))
        .reverse();
    case "models_top_practice_quiz_scores_view":
      return [
        ...new Set([
          ...state.scores.map((row) => row.model_id),
          ...Object.keys(state.deviceScores).map(Number),
        ]),
      ].map((id) => ({
        user_id: USER.id,
        model_id: id,
        topscores: state.scores
          .filter((row) => row.model_id === id)
          .map(({ result }) => result.score)
          .concat(state.deviceScores[id] ?? [])
          .sort((a, b) => b - a)
          .slice(0, 3),
      }));
  }
  return null;
};

// Made by `expo export` in .github/workflows/ios.yml.
const UPDATE_DIR = path.join(__dirname, "../../build/update");

// The same answer as Expo's update service gives. With `code`, the update has
// that instead of the app's real code.
const makeUpdate = (code) => {
  const { bundle, assets } = JSON.parse(
    fs.readFileSync(path.join(UPDATE_DIR, "metadata.json"), "utf8"),
  ).fileMetadata.ios;
  const id = crypto.randomUUID();
  const contents = new Map();
  const describe = (content, contentType, ext) => {
    const key = crypto.createHash("md5").update(content).digest("hex");
    contents.set(key, content);
    return {
      key,
      hash: crypto.createHash("sha256").update(content).digest("base64url"),
      contentType,
      ...(ext ? { fileExtension: `.${ext}` } : {}),
      url: `${URL_BASE}/updates/${id}/${key}`,
    };
  };
  const read = (file) => fs.readFileSync(path.join(UPDATE_DIR, file));
  return {
    id,
    contents,
    manifest: {
      id,
      createdAt: new Date().toISOString(),
      launchAsset: describe(
        code ? Buffer.from(code) : read(bundle),
        "application/javascript",
      ),
      assets: assets.map((asset) =>
        describe(read(asset.path), "application/octet-stream", asset.ext),
      ),
      metadata: {},
      extra: { expoClient: require("../../app.json").expo },
    },
  };
};

const BACK_TO_BUILT_IN = "back to built in";
// The same time in every answer, as from Expo. An app takes another time for
// another undo.
let undoneAt;

const answerUpdate = (headers) => {
  state.runningUpdate = headers["expo-current-update-id"]?.toLowerCase();
  state.builtInUpdate = headers["expo-embedded-update-id"]?.toLowerCase();
  const common = { "expo-protocol-version": "1", "expo-sfv-version": "0" };
  if (!state.update) return { status: 204, headers: common };
  if (state.update === BACK_TO_BUILT_IN) {
    const directive = {
      type: "rollBackToEmbedded",
      parameters: { commitTime: (undoneAt ??= new Date().toISOString()) },
    };
    return {
      headers: { ...common, "content-type": "multipart/mixed; boundary=part" },
      text: [
        "--part",
        'content-disposition: form-data; name="directive"',
        "content-type: application/json",
        "",
        JSON.stringify(directive),
        "--part--",
        "",
      ].join("\r\n"),
    };
  }
  return {
    headers: { ...common, "content-type": "application/expo+json" },
    text: JSON.stringify({
      ...state.update.manifest,
      runtimeVersion: headers["expo-runtime-version"],
    }),
  };
};

const handle = async (request, body) => {
  const { method } = request;
  const { pathname, searchParams, search } = new URL(request.url, URL_BASE);

  if (pathname === "/updates") return answerUpdate(request.headers);
  if (pathname.startsWith("/updates/")) {
    const [, , id, key] = pathname.split("/");
    const content = state.update?.id === id && state.update.contents.get(key);
    if (!content) return { status: 404, json: {} };
    return {
      headers: { "content-type": "application/octet-stream" },
      text: content,
    };
  }

  const signedIn = request.headers.authorization === `Bearer ${TOKEN}`;

  if (pathname === "/rest/v1/rpc/get_numblitz_server") {
    return { json: `${URL_BASE}/api` };
  }
  const trick = /^\/api\/generate\/model\/([\w-]+)$/.exec(pathname)?.[1];
  if (trick) {
    const problems =
      state.nextProblems ??
      (await getProblems(trick, Number(searchParams.get("amount"))));
    state.nextProblems = null;
    state.quizzes.push({ trick, problems });
    return { json: { problems } };
  }

  if (pathname === "/api/search") {
    state.searches.push(searchParams.get("text"));
    const response = await fromProblemServer(`/search${search}`);
    return { status: response.status, json: await response.json() };
  }

  // How to work out each missed problem. The server saves nothing.
  if (pathname === "/api/steps" && method === "POST") {
    const response = await fromProblemServer("/steps", {
      method,
      headers: { "content-type": "application/json" },
      body,
    });
    return { status: response.status, json: await response.json() };
  }

  // Google's own page is skipped: the browser goes straight back to the app.
  if (pathname === "/auth/v1/authorize") {
    const back = searchParams.get("redirect_to");
    if (!back?.startsWith("numblitz://")) return { status: 400, json: {} };
    return {
      status: 302,
      headers: {
        location: `${back}#access_token=${TOKEN}&refresh_token=test-refresh&expires_in=86400&token_type=bearer`,
      },
    };
  }
  if (pathname === "/auth/v1/user" && signedIn) return { json: USER };
  // The second one takes the code from the email.
  if (pathname === "/auth/v1/token" || pathname === "/auth/v1/verify") {
    return {
      json: {
        access_token: TOKEN,
        refresh_token: "test-refresh",
        token_type: "bearer",
        expires_in: 86400,
        expires_at: EXPIRES,
        user: USER,
      },
    };
  }
  if (pathname === "/auth/v1/logout") return { status: 204 };

  // The real one is in the migration take_device_scores.
  if (pathname === "/rest/v1/rpc/take_device_scores" && signedIn) {
    if (state.isNewAccount) state.deviceScores = JSON.parse(body).best;
    return { json: state.isNewAccount };
  }

  if (
    signedIn &&
    ["my_parent_email", "my_deletion_email"].some(
      (name) => pathname === `/rest/v1/rpc/${name}`,
    )
  )
    return { json: state.parentEmail };

  if (pathname === "/rest/v1/rpc/get_oldest_app")
    return { json: state.oldestApp ? [state.oldestApp] : [] };

  if (pathname === "/rest/v1/rpc/send_feedback") {
    state.feedback.push(JSON.parse(body));
    return { status: 204 };
  }

  if (pathname === "/rest/v1/rpc/delete_user" && signedIn) {
    state.parentEmail = null;
    state.accountsDeleted++;
    reset();
    Object.assign(contest.state, {
      parent: null,
      hasAgreed: false,
      student: null,
    });
    return { status: 204 };
  }

  if (pathname === "/test/forget-purchase") {
    state.purchase = null;
    return { json: {} };
  }

  // The real one asks Apple. Buying is only tried in `scripts/ios/store`.
  if (pathname === "/functions/v1/membership/apple" && signedIn && state.sells)
    state.purchase = JSON.parse(body).transaction;
  if (
    pathname === "/functions/v1/membership" ||
    (pathname === "/functions/v1/membership/apple" && state.purchase)
  ) {
    const renews = new Date(Date.now() + 30 * 24 * 3600_000).toISOString();
    return {
      json: {
        // Off, as in the real one for nearly everyone.
        is_on: state.sells,
        is_owner: false,
        prints_locked: true,
        can_pay: false,
        can_buy: state.sells,
        is_test: false,
        free_until: contest.state.member ? contest.freeUntil() : null,
        payment:
          signedIn && state.purchase
            ? {
                by: "apple",
                failed: false,
                paid_until: renews,
                renews_at: renews,
                ends_at: null,
              }
            : null,
      },
    };
  }

  if (pathname.startsWith(CONTEST)) {
    // Without it, our server can't tell this app from those that sell nothing.
    if (request.headers["x-numblitz-app"] !== "ios-store")
      return { status: 400, json: { detail: "the app didn't say what it is" } };
    const path = pathname.slice(CONTEST.length);
    const sent = body ? JSON.parse(body) : undefined;
    const answer = await contest.handle(`${method} ${path}`, {
      params: searchParams,
      body: sent,
      signedIn,
      token: "test-token-hash",
      getSolutions,
    });
    if (answer) {
      const student = path === "/student" ? sent : contest.state.student;
      if (student && ["/student", "/enter"].includes(path)) {
        const { name, grade } = student;
        Object.assign(state.profile, { full_name: name, grade });
      }
      return answer;
    }
  }

  if (pathname.startsWith(TUTOR)) {
    if (request.headers["x-numblitz-app"] !== "ios-store")
      return { status: 400, json: { detail: "the app didn't say what it is" } };
    const answer = await tutor.handle(
      `${method} ${pathname.slice(TUTOR.length)}`,
      {
        params: searchParams,
        body: body ? JSON.parse(body) : undefined,
        signedIn,
        isMember: contest.state.member,
        hasPermission: contest.state.hasAgreed,
        parentEmail: state.parentEmail,
      },
    );
    if (answer) return answer;
  }

  const table = pathname.replace("/rest/v1/", "");
  const rows = signedIn ? accountRows(table, searchParams) : null;
  if (rows && method === "GET") {
    if (request.headers.accept?.includes("pgrst.object")) {
      return rows.length === 1
        ? { json: rows[0] }
        : { status: 406, json: { code: "PGRST116", message: "not one row" } };
    }
    return { json: rows };
  }
  if (signedIn && table === "scores" && method === "POST") {
    if (state.failNextSave) {
      state.failNextSave = false;
      return { status: 503, json: { message: "test failure" } };
    }
    state.scores.push({
      id: state.scores.length + 1,
      created_at: new Date().toISOString(),
      ...JSON.parse(body),
    });
    return { status: 201 };
  }

  // Not the owner's real details, because the pictures are public.
  if (table === "contact" && method === "GET") {
    return {
      json: {
        name: "Test Owner",
        address: "1 Test St, Austin, TX 78701",
        phone: "555-555-0100",
        email: "owner@example.com",
      },
    };
  }

  if (PUBLIC_READS.test(pathname) && method === "GET") {
    await new Promise((resolve) => setTimeout(resolve, state.delay));
    const response = await real(pathname + search, {
      // The database hides pages from apps that can't show them, by these.
      headers: Object.fromEntries(
        ["accept", "x-client-info", "x-numblitz-estimates"]
          .filter((name) => request.headers[name])
          .map((name) => [name, request.headers[name]]),
      ),
    });
    return {
      status: response.status,
      headers: { "content-type": response.headers.get("content-type") ?? "" },
      text: response.ok
        ? JSON.stringify((await response.json()).map(withOwnLesson))
        : await response.text(),
    };
  }

  state.unknown.push(`${method} ${pathname}`);
  return {
    status: 501,
    json: { message: `not available in tests: ${pathname}` },
  };
};

const start = () =>
  new Promise((resolve) => {
    const server = http.createServer((request, response) => {
      const chunks = [];
      request.on("data", (chunk) => chunks.push(chunk));
      request.on("end", () => {
        handle(request, Buffer.concat(chunks).toString())
          .catch((error) => ({ status: 502, json: { message: error.message } }))
          .then(({ status = 200, headers = {}, json, text, lost }) => {
            if (lost) {
              console.log(`    [app] lost ${request.url.split("?")[0]}`);
              response.destroy();
              return;
            }
            console.log(
              `    [app] ${status} ${request.method} ${request.url.split("?")[0]}`,
            );
            response.writeHead(status, {
              ...(json === undefined
                ? {}
                : { "content-type": "application/json" }),
              ...headers,
            });
            response.end(
              text ?? (json === undefined ? "" : JSON.stringify(json)),
            );
          });
      });
    });
    server.listen(PORT, () => resolve(server));
  });

module.exports = {
  start,
  state,
  getProblems,
  learnPages,
  realJson,
  makeUpdate,
  BACK_TO_BUILT_IN,
  URL_BASE,
};
