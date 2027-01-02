import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { QueryClient } from "@tanstack/react-query";
import { Platform } from "react-native";
import { Database } from "./database.types";
import { patientFetch } from "./patientFetch";

import type { PageData } from "./site/pageData";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_API_URL ?? "";
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_API_KEY ?? "";

export const supabase = createClient<Database>(supabaseUrl, supabaseKey, {
  auth: {
    ...Platform.select({
      native: { storage: AsyncStorage },
      default: {},
    }),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  global: {
    fetch: (input, options) => patientFetch(input, options),
    // Without it, `tricks_view` leaves out the pages about estimating, because
    // older iPhone apps take only the exact answer.
    headers: Platform.OS === "web" ? {} : { "x-numblitz-estimates": "yes" },
  },
});

export const queryClient = new QueryClient();

// `app/+html.tsx` writes it into the website's pages.
if (Platform.OS === "web" && typeof window !== "undefined") {
  const { pageData } = window as { pageData?: PageData };
  for (const [key, value] of pageData ?? []) {
    queryClient.setQueryData(key, value);
  }
}
