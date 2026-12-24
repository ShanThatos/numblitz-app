/** @jest-environment node */
import { disconnectApple } from "../supabase/functions/disconnect-apple/apple";

const mockFetch = jest.fn<
  Promise<Response>,
  [string, { body: string; headers: Record<string, string> }]
>();
const base64 = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const idToken = (sub: string) => `${base64({})}.${base64({ sub })}.signature`;

let publicKey: CryptoKey;
let settings: Parameters<typeof disconnectApple>[1];

beforeAll(async () => {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  publicKey = pair.publicKey;
  const pkcs8 = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
  const lines = Buffer.from(pkcs8).toString("base64").replace(/.{64}/g, "$&\n");
  settings = {
    supabaseUrl: "https://db.example",
    supabaseKey: "anon",
    clientId: "com.example.app",
    teamId: "TEAM",
    keyId: "KEY",
    privateKey: `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----\n`,
  };
});

/** Answers as Supabase and Apple would for this Apple account. */
const serve = (answers: Record<string, Response>) => {
  global.fetch = mockFetch as never;
  mockFetch.mockReset().mockImplementation((url) => {
    const path = new URL(url).pathname;
    return Promise.resolve(answers[path] ?? new Response("", { status: 500 }));
  });
};
const signedIn = () =>
  Response.json({
    identities: [{ provider: "apple", identity_data: { sub: "person" } }],
  });
const tokens = (sub: string) =>
  Response.json({ id_token: idToken(sub), refresh_token: "refresh" });

const call = (body: object = { code: "code" }, changes = {}) =>
  disconnectApple(
    new Request("https://db.example/functions/v1/disconnect-apple", {
      method: "POST",
      headers: { authorization: "Bearer session" },
      body: JSON.stringify(body),
    }),
    { ...settings, ...changes },
  );
const paths = () => mockFetch.mock.calls.map(([url]) => new URL(url).pathname);

test("disconnects the person's own Apple account", async () => {
  serve({
    "/auth/v1/user": signedIn(),
    "/auth/token": tokens("person"),
    "/auth/revoke": new Response(""),
  });
  expect((await call()).status).toBe(200);
  expect(paths()).toEqual(["/auth/v1/user", "/auth/token", "/auth/revoke"]);
  expect(mockFetch.mock.calls[0][1].headers.authorization).toBe(
    "Bearer session",
  );

  const sent = new URLSearchParams(mockFetch.mock.calls[2][1].body);
  expect(sent.get("token")).toBe("refresh");
  expect(sent.get("client_id")).toBe("com.example.app");

  const [head, claims, signature] = (sent.get("client_secret") ?? "").split(
    ".",
  );
  expect(JSON.parse(Buffer.from(head, "base64url").toString())).toEqual({
    alg: "ES256",
    kid: "KEY",
  });
  expect(JSON.parse(Buffer.from(claims, "base64url").toString())).toMatchObject(
    { iss: "TEAM", sub: "com.example.app", aud: "https://appleid.apple.com" },
  );
  const isValid = await crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    publicKey,
    Buffer.from(signature, "base64url"),
    Buffer.from(`${head}.${claims}`),
  );
  expect(isValid).toBe(true);
});

test("leaves another Apple account connected", async () => {
  serve({ "/auth/v1/user": signedIn(), "/auth/token": tokens("someone else") });
  expect((await call()).status).toBe(403);
  expect(paths()).not.toContain("/auth/revoke");
});

test("asks Apple nothing without a session", async () => {
  serve({ "/auth/v1/user": new Response("", { status: 401 }) });
  expect((await call()).status).toBe(401);
  expect(paths()).toEqual(["/auth/v1/user"]);
});

test("reports a missing key, a missing code and Apple's refusal", async () => {
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  serve({
    "/auth/v1/user": signedIn(),
    "/auth/token": new Response('{"error":"invalid_grant"}', { status: 400 }),
  });
  expect((await call({ code: "code" }, { privateKey: "" })).status).toBe(503);
  expect((await call({})).status).toBe(400);
  expect((await call()).status).toBe(502);
});
