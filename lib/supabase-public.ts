// The league's Supabase project and its publishable key. A publishable key is meant to be public: it can only call what the
// database grants to anonymous visitors (here, the alerts function and two narrow helper functions).
export const SUPABASE_URL = "https://ejhsivpivizilkipexfq.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_AT10nv81QOpvD3k02Waumw_aX-aRcEs";

/** Calls a database function over the REST API. Gives up after `timeoutMs` and returns null on any failure. */
export async function callRpc<T>(name: string, args: Record<string, unknown>, opts: { timeoutMs?: number; fetchImpl?: typeof fetch; keepalive?: boolean } = {}): Promise<T | null> {
  const { timeoutMs = 1500, fetchImpl = fetch, keepalive } = opts;
  try {
    const res = await fetchImpl(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "content-type": "application/json" },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(timeoutMs),
      keepalive,
    });
    if (!res.ok) return null;
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  } catch {
    return null;
  }
}
