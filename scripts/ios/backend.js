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

const PUBLIC_READS =
  /^\/rest\/v1\/(mathgen_models_view|mathgen_categories|rpc\/get_trick_of_the_day|rpc\/health)$/;

const USER = {
  id: "00000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: "tester@example.com",
  created_at: "2026-01-15T12:00:00Z",
  app_metadata: { provider: "google", providers: ["google"] },
  user_metadata: { full_name: "Test Learner" },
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
  accountsDeleted: 0,
  // Every set of problems given to the app, newest last.
  quizzes: [],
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
    full_name: USER.user_metadata.full_name,
    avatar_url: null,
    recently_viewed: "",
  };
  state.scores = [];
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

const getProblems = async (trick, amount) => {
  const server = await realJson("/rest/v1/rpc/get_numblitz_server", {
    method: "POST",
    body: "{}",
  });
  const response = await fetch(
    `${server.replace(/\/$/, "")}/generate/model/${trick}?amount=${amount}`,
    { signal: AbortSignal.timeout(30_000) },
  );
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${trick}`);
  return (await response.json()).problems;
};

const average = (list) => list.reduce((a, b) => a + b, 0) / list.length;

// The parts of the database that belong to one account.
const accountRows = (table, params) => {
  const equals = (name) => params.get(name)?.replace(/^eq\./, "");
  const scoreValues = state.scores.map(({ result }) => result.score);
  switch (table) {
    case "profiles":
      return [state.profile];
    case "scores":
      return state.scores
        .filter((row) => !equals("id") || String(row.id) === equals("id"))
        .reverse();
    case "dashboard_completed_scores_view":
      return scoreValues.length ? [{ user_id: USER.id, complete: 2 }] : [];
    case "dashboard_average_scores_view":
      return scoreValues.length
        ? [{ user_id: USER.id, average: average(scoreValues) }]
        : [];
    case "models_top_practice_quiz_scores_view": {
      const top = state.scores
        .filter((row) => String(row.model_id) === equals("model_id"))
        .map(({ result }) => result.score)
        .sort((a, b) => b - a)
        .slice(0, 3);
      return top.length
        ? [
            {
              user_id: USER.id,
              model_id: Number(equals("model_id")),
              topscores: top,
            },
          ]
        : [];
    }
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

  if (pathname === "/rest/v1/rpc/delete_user" && signedIn) {
    state.accountsDeleted++;
    reset();
    return { status: 204 };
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
  if (signedIn && table === "profiles" && method === "PATCH") {
    Object.assign(state.profile, JSON.parse(body));
    return { status: 204 };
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

  if (
    PUBLIC_READS.test(pathname) &&
    (method === "GET" || table.startsWith("rpc/"))
  ) {
    await new Promise((resolve) => setTimeout(resolve, state.delay));
    const response = await real(pathname + search, {
      method,
      headers: { accept: request.headers.accept ?? "*/*" },
      ...(method === "POST" ? { body: body || "{}" } : {}),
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
