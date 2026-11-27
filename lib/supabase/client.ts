import { createBrowserClient } from "@supabase/ssr";
import { requireSupabaseConfig, supabaseAnonKey, supabaseUrl } from "@/lib/config";

export function createClient() {
  requireSupabaseConfig();
  return createBrowserClient(supabaseUrl!, supabaseAnonKey!);
}
