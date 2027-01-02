import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthClient } from "@supabase/auth-js";
import { PostgrestClient } from "@supabase/postgrest-js";
import { QueryClient } from "@tanstack/react-query";
import { Platform } from "react-native";
import { Database } from "./database.types";
import { patientFetch } from "./patientFetch";

import type { PageData } from "./site/pageData";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_API_URL ?? "";
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_API_KEY ?? "";

const fetchPatiently: typeof fetch = (input, options) =>
  patientFetch(input, options);

const auth = new AuthClient({
  url: `${supabaseUrl}/auth/v1`,
  headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
  // The name that createClient() of supabase-js gives it. Another one signs everybody out.
  storageKey: `sb-${/\/\/([^.:/]*)/.exec(supabaseUrl)?.[1] ?? ""}-auth-token`,
  ...Platform.select({
    native: { storage: AsyncStorage },
    default: {},
  }),
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: false,
  fetch: fetchPatiently,
});

const database = new PostgrestClient<Database>(`${supabaseUrl}/rest/v1`, {
  // Without it, `tricks_view` leaves out the pages about estimating, because
  // older iPhone apps take only the exact answer.
  headers: Platform.OS === "web" ? {} : { "x-numblitz-estimates": "yes" },
  fetch: async (input, options) => {
    const { data } = await auth.getSession();
    const headers = new Headers(options?.headers);
    headers.set("apikey", supabaseKey);
    headers.set(
      "Authorization",
      `Bearer ${data.session?.access_token ?? supabaseKey}`,
    );
    return fetchPatiently(input, { ...options, headers });
  },
});

/**
 * Supabase's own library also brings file storage and live updates, which we don't use, and
 * which every visitor of the website would download.
 */
export const supabase = {
  auth,
  from: database.from.bind(database),
  rpc: database.rpc.bind(database),
};

export const queryClient = new QueryClient();

// The website's pages arrive with the tricks they show, so nobody waits for
// them. The server read them less than two minutes ago.
if (Platform.OS === "web" && typeof window !== "undefined") {
  const { pageData } = window as { pageData?: PageData };
  for (const [key, value] of pageData ?? []) {
    queryClient.setQueryData(key, value);
  }
}
