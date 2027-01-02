import { disconnectApple } from "./apple.ts";

const read = (name: string) => Deno.env.get(name);

Deno.serve((request) =>
  disconnectApple(request, {
    supabaseUrl: read("SUPABASE_URL") ?? "",
    supabaseKey:
      JSON.parse(read("SUPABASE_PUBLISHABLE_KEYS") ?? "{}").default ?? "",
    clientId: "com.shanthatos.numblitz",
    teamId: read("APPLE_TEAM_ID"),
    keyId: read("APPLE_KEY_ID"),
    privateKey: read("APPLE_PRIVATE_KEY"),
  }),
);
