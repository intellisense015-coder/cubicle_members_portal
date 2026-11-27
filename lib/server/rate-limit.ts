import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { demoMode, supabaseUrl } from "@/lib/config";
import { rateLimitKey, requestIp } from "@/lib/server/request-security";

type LimitResult = { allowed: boolean; retryAfterSeconds: number };
const localBuckets = new Map<string, { count: number; resetAt: number }>();

export async function checkRateLimit(request: Request, bucket: string, identifier: string, limit: number, windowSeconds: number): Promise<LimitResult> {
  if (demoMode) return { allowed: true, retryAfterSeconds: 0 };
  const key = rateLimitKey(`${bucket}:${identifier}:${requestIp(request)}`);
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceKey && supabaseUrl) {
    const service = createSupabaseClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await service.rpc("consume_os_rate_limit", { p_bucket_key: key, p_limit: limit, p_window_seconds: windowSeconds });
    const result = Array.isArray(data) ? data[0] : data;
    if (error || !result) return { allowed: false, retryAfterSeconds: 60 };
    return { allowed: result.allowed === true, retryAfterSeconds: Number(result.retry_after_seconds ?? 0) };
  }
  if (process.env.NODE_ENV === "production") return { allowed: false, retryAfterSeconds: 60 };
  const now = Date.now();
  const current = localBuckets.get(key);
  if (!current || current.resetAt <= now) {
    localBuckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  current.count += 1;
  return { allowed: current.count <= limit, retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) };
}
