import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "./env";

export function createClient() {
  const env = getSupabasePublicEnv();
  if (!env) throw new Error("Supabase is not configured. Add the project URL and publishable key to .env.local.");
  return createBrowserClient(env.url, env.key);
}
