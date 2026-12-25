// Stands between the app under test and the real services.
//
// Public reads (tricks, problems) pass through to production, so the app is
// tested with what customers get. Everything about an account is made up here:
// nothing in this file can write to production or read anyone's data.
const http = require("node:http");

const env = require("../../eas.json").build.production.env;
const SUPABASE = env.EXPO_PUBLIC_SUPABASE_API_URL;
const KEY = env.EXPO_PUBLIC_SUPABASE_API_KEY;
const PORT = 4010;
const URL_BASE = `http://localhost:${PORT}`;

const PUBLIC_READS = /^\/rest\/v1\/(tricks_view|trick_families)$/;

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

const handle = async (request, body) => {
  const { method } = request;
  const { pathname, searchParams, search } = new URL(request.url, URL_BASE);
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
  if (pathname === "/auth/v1/token") {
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

  if (pathname === "/rest/v1/rpc/delete_user" && signedIn) {
    state.accountsDeleted++;
    reset();
    return { status: 204 };
  }

  // Nobody here is a member, so the profile page shows the scores.
  if (pathname === "/functions/v1/contest/progress" && signedIn)
    return { json: { member: false } };

  if (
    pathname === "/functions/v1/contest/student" &&
    method === "POST" &&
    signedIn
  ) {
    const { name, grade } = JSON.parse(body);
    Object.assign(state.profile, { full_name: name, grade });
    return { json: { name, grade } };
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
      headers: { accept: request.headers.accept ?? "*/*" },
    });
    return {
      status: response.status,
      headers: { "content-type": response.headers.get("content-type") ?? "" },
      text: await response.text(),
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
          .then(({ status = 200, headers = {}, json, text }) => {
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

module.exports = { start, state, getProblems, realJson, URL_BASE };
