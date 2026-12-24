/**
 * Ends a person's "Sign in with Apple" link to NumBlitz.
 *
 * Apple gives a name only the first time someone connects. If the link outlives
 * a deleted account, the next account from the same person has no name. Apple
 * also asks apps to end the link when an account is deleted.
 *
 * https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple
 */

const APPLE = "https://appleid.apple.com";

export interface Settings {
  supabaseUrl: string;
  supabaseKey: string;
  /** The app's bundle identifier. */
  clientId: string;
  teamId?: string;
  keyId?: string;
  /** The contents of the .p8 file from Apple. */
  privateKey?: string;
}

interface SupabaseUser {
  identities?: { provider: string; identity_data?: { sub?: string } }[];
}

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const encodeJson = (value: object) =>
  base64Url(new TextEncoder().encode(JSON.stringify(value)));

const readPrivateKey = (pem: string) => {
  const base64 = pem.replace(/-----[A-Z ]+-----|\\n|\s/g, "");
  return crypto.subtle.importKey(
    "pkcs8",
    Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0)),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
};

const createClientSecret = async (
  teamId: string,
  keyId: string,
  privateKey: string,
  clientId: string,
) => {
  const now = Math.floor(Date.now() / 1000);
  const content = [
    encodeJson({ alg: "ES256", kid: keyId }),
    encodeJson({
      iss: teamId,
      iat: now,
      exp: now + 300,
      aud: APPLE,
      sub: clientId,
    }),
  ].join(".");
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    await readPrivateKey(privateKey),
    new TextEncoder().encode(content),
  );
  return `${content}.${base64Url(new Uint8Array(signature))}`;
};

const readSubject = (idToken: string) => {
  const payload = idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  return (JSON.parse(atob(payload)) as { sub?: string }).sub;
};

const postToApple = (path: string, fields: Record<string, string>) =>
  fetch(APPLE + path, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields).toString(),
    signal: AbortSignal.timeout(8000),
  });

const answer = (status: number, result: string) =>
  new Response(JSON.stringify({ result }), {
    status,
    headers: { "content-type": "application/json" },
  });

export const disconnectApple = async (
  request: Request,
  settings: Settings,
): Promise<Response> => {
  if (request.method !== "POST") return answer(405, "POST only");
  const { clientId, teamId, keyId, privateKey } = settings;
  if (!teamId || !keyId || !privateKey) {
    return answer(503, "the Apple key is not set up");
  }

  const body = (await request.json().catch(() => null)) as {
    code?: unknown;
  } | null;
  const code = body?.code;
  if (typeof code !== "string" || !code) return answer(400, "no code");

  const userResponse = await fetch(`${settings.supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: settings.supabaseKey,
      authorization: request.headers.get("authorization") ?? "",
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!userResponse.ok) return answer(401, "not signed in");
  const user = (await userResponse.json()) as SupabaseUser;
  const subjects = (user.identities ?? [])
    .filter(({ provider }) => provider === "apple")
    .map(({ identity_data: data }) => data?.sub);

  const client = {
    client_id: clientId,
    client_secret: await createClientSecret(
      teamId,
      keyId,
      privateKey,
      clientId,
    ),
  };
  const tokenResponse = await postToApple("/auth/token", {
    ...client,
    grant_type: "authorization_code",
    code,
  });
  if (!tokenResponse.ok) {
    // Apple's error text names the problem, never the person.
    console.error("Apple refused the code:", await tokenResponse.text());
    return answer(502, "Apple refused the code");
  }
  const tokens = (await tokenResponse.json()) as {
    id_token: string;
    refresh_token: string;
  };

  // Apple sent this token itself, so its signature needs no check. It can
  // still belong to another Apple account than the one being deleted.
  const subject = readSubject(tokens.id_token);
  if (!subject || !subjects.includes(subject)) {
    return answer(403, "another Apple account");
  }

  const revokeResponse = await postToApple("/auth/revoke", {
    ...client,
    token: tokens.refresh_token,
    token_type_hint: "refresh_token",
  });
  if (!revokeResponse.ok) {
    console.error("Apple did not disconnect:", await revokeResponse.text());
    return answer(502, "Apple did not disconnect");
  }
  return answer(200, "disconnected");
};
