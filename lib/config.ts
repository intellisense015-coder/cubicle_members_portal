const readEnv = (name: string) => process.env[name]?.trim() || undefined;

export const supabaseUrl = readEnv("NEXT_PUBLIC_SUPABASE_URL");
export const supabaseAnonKey = readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Demo mode must be explicitly enabled and is never allowed in production.
// This prevents a missing environment variable from silently creating a fake
// authentication/data environment in a deployed build.
export const demoMode = process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE === "true" && process.env.NODE_ENV !== "production";

export function requireSupabaseConfig() {
  if (!supabaseConfigured) {
    throw new Error("Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  }
}
